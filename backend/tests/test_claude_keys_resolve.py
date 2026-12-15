import base64
from unittest.mock import patch

import pytest

from app import claude_keys
from app.claude_keys import ClaudeKeyRequired, encrypt_key, mark_needs_attention, resolve_client
from app.config import settings
from app.models import AppUser, UserApiKey
from tests.auth_support import USER_ID, add_app_user

KEY = "sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789"


def _give_key(db, user_id=USER_ID, status="ok"):
    db.add(
        UserApiKey(
            user_id=user_id,
            ciphertext=encrypt_key(user_id, KEY),
            key_version=1,
            last4=KEY[-4:],
            status=status,
        )
    )
    db.commit()


def test_a_user_with_a_key_gets_a_client_built_from_it(db_session):
    add_app_user(db_session, USER_ID, role="user")
    _give_key(db_session)

    with patch("app.claude_keys.Anthropic") as constructor:
        client = resolve_client(db_session, USER_ID, "user")

    constructor.assert_called_once_with(api_key=KEY, timeout=180.0, max_retries=2)
    assert client is constructor.return_value


def test_a_user_without_a_key_must_connect_one(db_session):
    add_app_user(db_session, USER_ID, role="user")

    with pytest.raises(ClaudeKeyRequired) as excinfo:
        resolve_client(db_session, USER_ID, "user")

    assert excinfo.value.needs_attention is False


def test_a_user_never_falls_back_to_the_server_key(db_session, monkeypatch):
    monkeypatch.setattr(settings, "anthropic_api_key", "sk-ant-the-servers-own-key")
    add_app_user(db_session, USER_ID, role="user")

    with pytest.raises(ClaudeKeyRequired):
        resolve_client(db_session, USER_ID, "user")


def test_an_admin_without_a_personal_key_uses_the_server_key(db_session):
    add_app_user(db_session, USER_ID, role="admin")

    assert resolve_client(db_session, USER_ID, "admin") is None  # None: the server's own client


def test_an_admins_personal_key_takes_precedence(db_session):
    add_app_user(db_session, USER_ID, role="admin")
    _give_key(db_session)

    with patch("app.claude_keys.Anthropic") as constructor:
        client = resolve_client(db_session, USER_ID, "admin")

    assert client is constructor.return_value


@pytest.mark.parametrize("role", ["user", "admin"])
def test_a_flagged_key_asks_for_a_reconnect_and_never_falls_back(db_session, role):
    add_app_user(db_session, USER_ID, role=role)
    _give_key(db_session, status="needs_attention")

    with pytest.raises(ClaudeKeyRequired) as excinfo:
        resolve_client(db_session, USER_ID, role)

    assert excinfo.value.needs_attention is True


def test_a_key_that_cannot_be_decrypted_asks_for_a_reconnect(db_session, app_session_local):
    add_app_user(db_session, USER_ID, role="user")
    _give_key(db_session)
    db_session.query(UserApiKey).update({"ciphertext": b"not a real ciphertext at all......"})
    db_session.commit()

    with (
        patch("app.db.SessionLocal", app_session_local),
        pytest.raises(ClaudeKeyRequired) as excinfo,
    ):
        resolve_client(db_session, USER_ID, "user")

    assert excinfo.value.needs_attention is True


def test_mark_needs_attention_flips_the_row_and_the_admin_visible_state(
    db_session, app_session_local
):
    add_app_user(db_session, USER_ID, role="user")
    db_session.query(AppUser).update({"claude_key_state": "ok"})
    _give_key(db_session)

    with patch("app.db.SessionLocal", app_session_local):
        mark_needs_attention(USER_ID)

    db_session.expire_all()
    assert db_session.query(UserApiKey).one().status == "needs_attention"
    assert db_session.get(AppUser, USER_ID).claude_key_state == "needs_attention"


def test_mark_needs_attention_is_harmless_without_a_key(db_session, app_session_local):
    add_app_user(db_session, USER_ID, role="user")

    with patch("app.db.SessionLocal", app_session_local):
        mark_needs_attention(USER_ID)

    assert db_session.get(AppUser, USER_ID).claude_key_state == "none"


def test_the_decrypted_key_is_not_kept_in_a_module_global(db_session):
    add_app_user(db_session, USER_ID, role="user")
    _give_key(db_session)

    with patch("app.claude_keys.Anthropic"):
        resolve_client(db_session, USER_ID, "user")

    for name, value in vars(claude_keys).items():
        assert not (isinstance(value, str) and KEY in value), name
        assert not (isinstance(value, bytes) and KEY.encode() in value), name


def test_the_error_message_is_fixed_text():
    assert "Connect Claude" in str(ClaudeKeyRequired())
    assert "reconnect" in str(ClaudeKeyRequired(needs_attention=True)).lower()


def test_a_key_that_cannot_be_decrypted_is_flagged_for_the_user_and_the_admin(
    db_session, app_session_local, monkeypatch
):
    add_app_user(db_session, USER_ID, role="user")
    db_session.query(AppUser).update({"claude_key_state": "ok"})
    _give_key(db_session)
    # A different (valid) master secret, as after a rotation: the stored ciphertext no longer opens.
    monkeypatch.setattr(settings, "key_encryption_secret", base64.b64encode(b"x" * 32).decode())

    with patch("app.db.SessionLocal", app_session_local), pytest.raises(ClaudeKeyRequired):
        resolve_client(db_session, USER_ID, "user")

    db_session.expire_all()
    assert db_session.query(UserApiKey).one().status == "needs_attention"
    assert db_session.get(AppUser, USER_ID).claude_key_state == "needs_attention"


def test_the_check_only_dependency_never_decrypts(db_session, monkeypatch):
    add_app_user(db_session, USER_ID, role="user")
    _give_key(db_session)
    monkeypatch.setattr(settings, "key_encryption_secret", base64.b64encode(b"x" * 32).decode())

    claude_keys._usable_key_row(db_session, USER_ID, "user")  # no error: nothing is decrypted


@pytest.mark.parametrize("change", ["replace", "remove", "reconnect"])
def test_decryption_failure_cannot_flag_a_changed_credential(
    db_session, app_session_local, change, caplog
):
    from app.routers.claude_key import _store

    add_app_user(db_session, USER_ID, role="user")
    _store(db_session, USER_ID, KEY)
    original = db_session.query(UserApiKey).one().ciphertext

    def fail_after_change(user_id, ciphertext):
        assert ciphertext == original
        if change in {"remove", "reconnect"}:
            db_session.query(UserApiKey).delete()
            db_session.query(AppUser).update({"claude_key_state": "none"})
            db_session.commit()
        if change != "remove":
            _store(db_session, USER_ID, KEY if change == "reconnect" else KEY + "new")
        raise claude_keys.KeyEncryptionError("stored key could not be decrypted")

    with (
        patch("app.db.SessionLocal", app_session_local),
        patch("app.claude_keys.decrypt_key", side_effect=fail_after_change),
        pytest.raises(ClaudeKeyRequired),
    ):
        resolve_client(db_session, USER_ID, "user")

    db_session.expire_all()
    row = db_session.query(UserApiKey).one_or_none()
    assert row is None if change == "remove" else row.status == "ok"
    assert db_session.get(AppUser, USER_ID).claude_key_state == (
        "none" if change == "remove" else "ok"
    )
    assert KEY not in caplog.text
    assert repr(original) not in caplog.text
    assert original.hex() not in caplog.text


@pytest.mark.parametrize("changed", [False, True])
def test_provider_failure_only_flags_the_key_used(db_session, app_session_local, changed):
    from app.routers.claude_key import _store

    add_app_user(db_session, USER_ID, role="user")
    _store(db_session, USER_ID, KEY)
    if changed:
        _store(db_session, USER_ID, KEY + "new")
    with patch("app.db.SessionLocal", app_session_local):
        mark_needs_attention(USER_ID, expected_api_key=KEY)

    db_session.expire_all()
    expected = "ok" if changed else "needs_attention"
    assert db_session.query(UserApiKey).one().status == expected
    assert db_session.get(AppUser, USER_ID).claude_key_state == expected
