import asyncio
import logging
from unittest.mock import AsyncMock, patch

import pytest
from anthropic import Anthropic

from app.agents.graph import run_graph_for_ticker
from app.claude_keys import encrypt_key
from app.models import UserApiKey
from tests.auth_support import USER_ID, add_app_user


def test_run_graph_for_stock_produces_buy_recommendation():
    quote = {
        "price": 86.0,
        "closes": [100.0] * 200 + [100.0 - i for i in range(1, 15)],
    }
    fundamentals = {
        "peg_ratio": 0.9,
        "roe": 0.22,
        "debt_to_equity": 0.3,
        "revenue_growth": 0.18,
        "profit_margin": 0.20,
    }
    with (
        patch("app.agents.market_data.fetch_quote_and_history", AsyncMock(return_value=quote)),
        patch("app.agents.market_data.fetch_fundamentals", AsyncMock(return_value=fundamentals)),
        patch("app.agents.context.build_context", AsyncMock(return_value="Some context")),
        patch("app.agents.news.run_news_agent", AsyncMock(return_value="Qualitative color")),
    ):
        result = asyncio.run(run_graph_for_ticker(USER_ID, "AAPL", "STOCK", is_held=False))

    assert result["fundamental_score"] == 100
    assert result["technical_signal"] == "OVERSOLD"
    assert result["action"] == "BUY"
    assert result["suggested_position_pct"] == 0.15
    assert result["context"] == "Some context"
    assert result["ai_analysis"] == "Qualitative color"


def test_run_graph_for_etf_skips_fundamentals_news_and_context_on_hold():
    quote = {"price": 100.0, "closes": [100.0] * 220}
    with (
        patch("app.agents.market_data.fetch_quote_and_history", AsyncMock(return_value=quote)),
        patch("app.agents.market_data.fetch_fundamentals", AsyncMock()) as mock_fundamentals,
        patch("app.agents.context.build_context", AsyncMock()) as mock_context,
        patch("app.agents.news.run_news_agent", AsyncMock(return_value=None)) as mock_news,
    ):
        result = asyncio.run(run_graph_for_ticker(USER_ID, "VWCE", "ETF", is_held=True))

    mock_fundamentals.assert_not_called()
    assert result["fundamental_score"] is None
    assert result["action"] == "HOLD"
    mock_context.assert_not_called()
    assert result["context"] is None
    mock_news.assert_not_called()
    assert result["ai_analysis"] is None


def test_run_graph_for_stock_with_no_fundamentals_data_skips_scoring():
    quote = {"price": 100.0, "closes": [100.0] * 220}
    empty_fundamentals = {
        "peg_ratio": None,
        "roe": None,
        "debt_to_equity": None,
        "revenue_growth": None,
        "profit_margin": None,
    }
    with (
        patch("app.agents.market_data.fetch_quote_and_history", AsyncMock(return_value=quote)),
        patch(
            "app.agents.market_data.fetch_fundamentals",
            AsyncMock(return_value=empty_fundamentals),
        ),
        patch("app.agents.context.build_context", AsyncMock()) as mock_context,
        patch("app.agents.news.run_news_agent", AsyncMock(return_value=None)) as mock_news,
    ):
        result = asyncio.run(run_graph_for_ticker(USER_ID, "AAPL", "STOCK", is_held=True))

    assert result["fundamental_score"] is None
    assert result["action"] is None
    mock_context.assert_not_called()
    assert result["context"] is None
    mock_news.assert_not_called()


def test_a_failing_web_opinion_does_not_discard_the_recommendation():
    quote = {
        "price": 86.0,
        "closes": [100.0] * 200 + [100.0 - i for i in range(1, 15)],
    }
    fundamentals = {
        "peg_ratio": 0.9,
        "roe": 0.22,
        "debt_to_equity": 0.3,
        "revenue_growth": 0.18,
        "profit_margin": 0.20,
    }
    with (
        patch("app.agents.market_data.fetch_quote_and_history", AsyncMock(return_value=quote)),
        patch("app.agents.market_data.fetch_fundamentals", AsyncMock(return_value=fundamentals)),
        patch("app.agents.context.build_context", AsyncMock(return_value="Some context")),
        patch(
            "app.agents.news.run_news_agent",
            AsyncMock(side_effect=RuntimeError("credit balance is too low")),
        ),
    ):
        result = asyncio.run(run_graph_for_ticker(USER_ID, "AAPL", "STOCK", is_held=False))

    assert result["action"] == "BUY"
    assert result["fundamental_score"] == 100
    assert result["ai_analysis"] is None


def _rejected_key_error():
    import anthropic
    import httpx

    return anthropic.AuthenticationError(
        "nope",
        response=httpx.Response(401, request=httpx.Request("POST", "https://api.anthropic.com")),
        body=None,
    )


def test_the_news_agent_receives_the_callers_client_and_a_rejected_key_is_flagged():
    from unittest.mock import MagicMock

    client = MagicMock()
    closes = [100.0 - i for i in range(60)]  # a steady fall: OVERSOLD
    with (
        patch(
            "app.agents.market_data.fetch_quote_and_history",
            AsyncMock(return_value={"price": closes[-1], "closes": closes}),
        ),
        patch("app.agents.market_data.fetch_fundamentals", AsyncMock(return_value={})),
        patch("app.agents.context.build_context", AsyncMock(return_value=None)),
        patch(
            "app.agents.news.run_news_agent", AsyncMock(side_effect=_rejected_key_error())
        ) as mock_news,
        patch("app.agents.graph.mark_needs_attention") as mark,
    ):
        result = asyncio.run(
            run_graph_for_ticker(USER_ID, "VWCE", "ETF", is_held=False, client=client)
        )

    assert mock_news.call_args.kwargs["client"] is client
    mark.assert_called_once_with(USER_ID, expected_api_key=client.api_key)
    assert result["ai_analysis"] is None  # the recommendation itself still comes through


def test_a_rejected_key_in_the_graph_is_never_logged(caplog):
    key = "sk-ant-api03-graph-log-check-0123456789"
    caplog.set_level(logging.DEBUG)
    closes = [100.0 - i for i in range(60)]
    with (
        patch(
            "app.agents.market_data.fetch_quote_and_history",
            AsyncMock(return_value={"price": closes[-1], "closes": closes}),
        ),
        patch("app.agents.market_data.fetch_fundamentals", AsyncMock(return_value={})),
        patch("app.agents.context.build_context", AsyncMock(return_value=None)),
        patch("app.agents.news.run_news_agent", AsyncMock(side_effect=_rejected_key_error())),
        patch("app.agents.graph.mark_needs_attention"),
    ):
        asyncio.run(
            run_graph_for_ticker(
                USER_ID, "VWCE", "ETF", is_held=False, client=Anthropic(api_key=key)
            )
        )

    assert key not in caplog.text


def test_an_admins_server_client_rejection_is_not_flagged():
    closes = [100.0 - i for i in range(60)]
    with (
        patch(
            "app.agents.market_data.fetch_quote_and_history",
            AsyncMock(return_value={"price": closes[-1], "closes": closes}),
        ),
        patch("app.agents.market_data.fetch_fundamentals", AsyncMock(return_value={})),
        patch("app.agents.context.build_context", AsyncMock(return_value=None)),
        patch("app.agents.news.run_news_agent", AsyncMock(side_effect=_rejected_key_error())),
        patch("app.agents.graph.mark_needs_attention") as mark,
    ):
        asyncio.run(run_graph_for_ticker(USER_ID, "VWCE", "ETF", is_held=False, client=None))

    mark.assert_not_called()


def _run_graph_with_news_error(error):
    from unittest.mock import MagicMock

    closes = [100.0 - i for i in range(60)]
    with (
        patch(
            "app.agents.market_data.fetch_quote_and_history",
            AsyncMock(return_value={"price": closes[-1], "closes": closes}),
        ),
        patch("app.agents.market_data.fetch_fundamentals", AsyncMock(return_value={})),
        patch("app.agents.context.build_context", AsyncMock(return_value=None)),
        patch("app.agents.news.run_news_agent", AsyncMock(side_effect=error)),
        patch("app.agents.graph.mark_needs_attention") as mark,
    ):
        asyncio.run(run_graph_for_ticker(USER_ID, "VWCE", "ETF", is_held=False, client=MagicMock()))
    return mark


def _bad_request(message):
    import anthropic
    import httpx

    request = httpx.Request("POST", "https://api.anthropic.com")
    return anthropic.BadRequestError(
        message, response=httpx.Response(400, request=request), body=None
    )


def test_an_out_of_credit_account_is_flagged_in_the_graph():
    mark = _run_graph_with_news_error(_bad_request("Your credit balance is too low"))

    mark.assert_called_once()
    assert mark.call_args.args == (USER_ID,)


def test_a_generic_bad_request_is_not_flagged_in_the_graph():
    mark = _run_graph_with_news_error(_bad_request("messages: text is empty"))

    mark.assert_not_called()


RUN_KEY = "sk-ant-api03-the-key-the-run-started-with"


@pytest.mark.parametrize(
    ("saved_key", "expected_status"),
    [(RUN_KEY, "needs_attention"), ("sk-ant-api03-the-replacement-key-111111", "ok")],
    ids=["same key", "replaced mid-run"],
)
def test_only_the_key_the_run_used_is_flagged(
    db_session, app_session_local, saved_key, expected_status
):
    add_app_user(db_session, USER_ID, role="user")
    db_session.add(
        UserApiKey(
            user_id=USER_ID,
            ciphertext=encrypt_key(USER_ID, saved_key),
            key_version=1,
            last4=saved_key[-4:],
            status="ok",
        )
    )
    db_session.commit()
    closes = [100.0 - i for i in range(60)]

    with (
        patch(
            "app.agents.market_data.fetch_quote_and_history",
            AsyncMock(return_value={"price": closes[-1], "closes": closes}),
        ),
        patch("app.agents.market_data.fetch_fundamentals", AsyncMock(return_value={})),
        patch("app.agents.context.build_context", AsyncMock(return_value=None)),
        patch("app.agents.news.run_news_agent", AsyncMock(side_effect=_rejected_key_error())),
        patch("app.db.SessionLocal", app_session_local),
    ):
        asyncio.run(
            run_graph_for_ticker(
                USER_ID, "VWCE", "ETF", is_held=False, client=Anthropic(api_key=RUN_KEY)
            )
        )

    db_session.expire_all()
    assert db_session.query(UserApiKey).one().status == expected_status
