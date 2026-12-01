"""The database is a network round trip away (about 20 ms in production), so the work every
request repeats must stay small: no transaction around the account and settings reads, and no
ping for a connection that was just used. Neither may weaken row-level security."""

import uuid
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import sessionmaker

from app import db as db_module
from app.db import autocommit_session, make_engine, open_user_session
from tests.conftest import APP_TEST_DATABASE_URL


@pytest.fixture()
def pooled_engine(engine: Engine) -> Generator[Engine, None, None]:
    """The app's own engine setup, on the restricted role."""
    built = make_engine(APP_TEST_DATABASE_URL)
    yield built
    built.dispose()


@pytest.fixture()
def clock(monkeypatch: pytest.MonkeyPatch) -> list[float]:
    """A clock the test moves by hand: clock[0] is "now" in seconds."""
    now = [1000.0]
    monkeypatch.setattr(db_module, "monotonic", lambda: now[0])
    return now


def _count_pings(engine: Engine, monkeypatch: pytest.MonkeyPatch) -> list[int]:
    pings: list[int] = []
    real_ping = engine.dialect.do_ping

    def counting_ping(dbapi_connection):  # type: ignore[no-untyped-def]
        pings.append(1)
        return real_ping(dbapi_connection)

    monkeypatch.setattr(engine.dialect, "do_ping", counting_ping)
    return pings


def _backend_pid(engine: Engine) -> int:
    with engine.connect() as conn:
        return int(conn.execute(text("SELECT pg_backend_pid()")).scalar_one())


def test_account_and_settings_reads_run_without_a_transaction(
    client: TestClient, app_engine: Engine
) -> None:
    seen: list[tuple[str, bool]] = []

    def record(conn, cursor, statement, parameters, context, executemany):  # type: ignore[no-untyped-def]
        seen.append((statement, conn.connection.dbapi_connection.autocommit))

    event.listen(app_engine, "before_cursor_execute", record)

    assert client.get("/me/usage").status_code == 200

    for table in ("app_users", "app_settings"):
        modes = [autocommit for statement, autocommit in seen if f"FROM {table}" in statement]
        assert modes and all(modes), f"{table} was read inside a transaction"


def test_autocommit_does_not_stay_on_the_pooled_connection(engine: Engine) -> None:
    one_connection = make_engine(APP_TEST_DATABASE_URL, pool_size=1, max_overflow=0)
    factory = sessionmaker(autocommit=False, autoflush=False, bind=one_connection)
    user_id = uuid.uuid4()
    try:
        with autocommit_session(factory) as db:
            first_pid = db.execute(text("SELECT pg_backend_pid()")).scalar_one()

        session = open_user_session(factory, user_id)
        try:
            # In autocommit the transaction-local setting would be gone by the second statement,
            # and row-level security would hide the user's own rows.
            pid = session.execute(text("SELECT pg_backend_pid()")).scalar_one()
            scoped_to = session.execute(
                text("SELECT current_setting('app.current_user_id', true)")
            ).scalar_one()
        finally:
            session.close()

        assert pid == first_pid
        assert scoped_to == str(user_id)
    finally:
        one_connection.dispose()


def test_a_just_used_connection_is_not_pinged(
    pooled_engine: Engine, clock: list[float], monkeypatch: pytest.MonkeyPatch
) -> None:
    pings = _count_pings(pooled_engine, monkeypatch)
    _backend_pid(pooled_engine)
    clock[0] += db_module.PING_AFTER_IDLE_SECONDS - 1

    _backend_pid(pooled_engine)

    assert pings == []


def test_an_idle_connection_that_died_is_replaced(
    pooled_engine: Engine, engine: Engine, clock: list[float], monkeypatch: pytest.MonkeyPatch
) -> None:
    pings = _count_pings(pooled_engine, monkeypatch)
    dead_pid = _backend_pid(pooled_engine)
    with engine.begin() as conn:  # the owner role plays the pooler dropping an idle connection
        conn.execute(text("SELECT pg_terminate_backend(:pid, 5000)"), {"pid": dead_pid})
    clock[0] += db_module.PING_AFTER_IDLE_SECONDS + 1

    assert _backend_pid(pooled_engine) != dead_pid
    assert len(pings) == 1  # the replacement is new, so it is not pinged


def test_a_dead_idle_connection_also_replaces_the_rest_of_the_pool(
    pooled_engine: Engine, engine: Engine, clock: list[float]
) -> None:
    older, recent = pooled_engine.connect(), pooled_engine.connect()
    pids = [int(c.execute(text("SELECT pg_backend_pid()")).scalar_one()) for c in (older, recent)]
    older.close()
    clock[0] += db_module.PING_AFTER_IDLE_SECONDS + 1
    recent.close()
    with engine.begin() as conn:  # a database restart drops both
        for pid in pids:
            conn.execute(text("SELECT pg_terminate_backend(:pid, 5000)"), {"pid": pid})

    # The idle one fails its ping. The recent one must not be trusted after that.
    first, second = _backend_pid(pooled_engine), _backend_pid(pooled_engine)

    assert not {first, second} & set(pids)
