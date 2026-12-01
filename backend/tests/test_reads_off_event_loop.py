"""The database is a network round trip away, and SQLAlchemy is synchronous: a query made on the
event loop freezes every other request until it answers. The reads behind the Today, Portfolio and
recommendation screens must therefore run in a worker thread."""

import asyncio
from collections.abc import Generator
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from app.models import Recommendation
from tests.auth_support import USER_ID


def _on_event_loop() -> bool:
    try:
        asyncio.get_running_loop()
    except RuntimeError:  # raised in a worker thread, which has no loop
        return False
    return True


@pytest.fixture()
def database_calls(app_engine: Engine) -> Generator[list[tuple[str, bool]], None, None]:
    """Every statement and rollback the API sends, with whether it ran on the event loop."""
    calls: list[tuple[str, bool]] = []

    def statement(conn, cursor, text, parameters, context, executemany):  # type: ignore[no-untyped-def]
        calls.append((text, _on_event_loop()))

    def rollback(conn):  # type: ignore[no-untyped-def]
        calls.append(("ROLLBACK", _on_event_loop()))

    event.listen(app_engine, "before_cursor_execute", statement)
    event.listen(app_engine, "rollback", rollback)
    yield calls
    event.remove(app_engine, "before_cursor_execute", statement)
    event.remove(app_engine, "rollback", rollback)


def _assert_off_loop(calls: list[tuple[str, bool]], table: str) -> None:
    assert any(f"FROM {table}" in text for text, _ in calls), f"{table} was never read"
    assert [text for text, on_loop in calls if on_loop] == []


@pytest.mark.parametrize(
    ("path", "table"),
    [
        ("/portfolio/summary", "holdings"),
        ("/portfolio/alerts", "recommendations"),
        ("/portfolio/insights", "watchlist_items"),
        ("/portfolio/analytics", "holdings"),
        ("/analysis/recommendations?status=PENDING", "recommendations"),
    ],
)
def test_screen_reads_run_off_the_event_loop(
    client: TestClient, database_calls: list[tuple[str, bool]], path: str, table: str
) -> None:
    assert client.get(path).status_code == 200

    _assert_off_loop(database_calls, table)


def test_one_recommendation_is_read_off_the_event_loop(
    client: TestClient, db_session: Session, database_calls: list[tuple[str, bool]]
) -> None:
    rec = Recommendation(
        user_id=USER_ID,
        ticker="AAPL",
        asset_type="STOCK",
        action="BUY",
        reasoning=["PEG 1.1"],
        status="PENDING",
    )
    db_session.add(rec)
    db_session.commit()

    quote = AsyncMock(return_value={"price": 150.0, "closes": [148.0, 150.0]})
    with patch("app.routers.analysis.fetch_quote_and_history", quote):
        assert client.get(f"/analysis/recommendations/{rec.id}").status_code == 200
        assert client.get("/analysis/recommendations/999999").status_code == 404

    _assert_off_loop(database_calls, "recommendations")
