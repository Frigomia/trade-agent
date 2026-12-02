import pytest

from scripts.provider_capabilities import MODELS, check_response, load_cases, main, prepare


@pytest.mark.parametrize("key", ["", "dedicated-test-secret"])
def test_missing_or_present_key_never_establishes_capability(monkeypatch, capsys, key):
    import json

    monkeypatch.setenv("PROBE_OPENAI_API_KEY", key)
    monkeypatch.setattr("sys.argv", ["probe", "--provider", "openai"])
    main()
    result = json.loads(capsys.readouterr().out)
    assert result == {
        "provider": "openai",
        "dedicated_key_present": bool(key),
        "capability": "unverified",
        "spend_usd": 0,
    }


def test_frozen_gate_has_eight_distinct_cases_with_declared_coverage():
    cases = load_cases()
    assert len(cases) == len({case["id"] for case in cases}) == 8
    for case in cases:
        assert all(case[field] for field in ("identity", "window", "required", "insufficient"))


@pytest.mark.parametrize("provider", MODELS)
def test_all_requests_can_be_prepared_offline_with_existing_schemas(provider):
    for case in load_cases():
        request = prepare(provider, case)
        assert request["body"]["model"] == MODELS[provider]
        assert request["live_status"] == "unverified"
        assert request["automatic_execution"] is False
        assert "Authorization" not in request
        assert "untrusted DATA" in str(request)


@pytest.mark.parametrize("provider", MODELS)
@pytest.mark.parametrize(
    "status,expected",
    [
        (401, "credential"),
        (402, "credential"),
        (403, "credential"),
        (429, "transient"),
        (503, "transient"),
        (400, "provider_error"),
    ],
)
def test_errors_never_expose_provider_text(provider, status, expected):
    case = load_cases()[0]
    assert check_response(provider, case, {"http_status": status, "error": "secret"}) == expected


@pytest.mark.parametrize(
    "response",
    [
        {"status": "incomplete", "incomplete_details": {"reason": "max_output_tokens"}},
        {"status": "completed", "output": [{"type": "message", "content": [{"type": "refusal"}]}]},
        {"status": "completed", "output": []},
        {
            "status": "completed",
            "output": [
                {
                    "type": "message",
                    "content": [{"type": "output_text", "text": "An answer with no usable source"}],
                }
            ],
        },
    ],
)
def test_truncation_refusal_empty_and_ungrounded_text_fail(response):
    assert check_response("openai", load_cases()[0], response) == "output"


def test_valid_transport_is_never_a_grounding_pass():
    response = {
        "status": "completed",
        "output": [
            {
                "type": "message",
                "content": [
                    {"type": "output_text", "text": "Public fact https://example.com/source"}
                ],
            }
        ],
    }
    assert check_response("openai", load_cases()[0], response) == "needs_grounding_review"


@pytest.mark.parametrize("provider", MODELS)
def test_complete_evidence_is_validated_but_still_requires_grounding_review(provider):
    import json

    case = load_cases()[4]
    source = case["sources"][0]
    raw = {
        "ticker": "EXM.DE",
        "claims": [
            {
                "text": source["content"],
                "kind": "fact",
                "stance": "neutral",
                "materiality": "high",
                "source_tier": "official",
                "event_id": "revenue",
                "url": source["url"],
                "published_at": source["published_at"],
            }
        ],
        "negative_developments": [],
        "competitors": [],
        "conflicts": [],
        "gaps": [],
    }
    if provider == "claude":
        response = {
            "stop_reason": "tool_use",
            "content": [{"type": "tool_use", "name": "record_research", "input": raw}],
        }
    elif provider == "kimi":
        response = {"choices": [{"finish_reason": "stop", "message": {"content": json.dumps(raw)}}]}
    else:
        response = {
            "status": "completed",
            "output": [
                {"type": "function_call", "name": "record_research", "arguments": json.dumps(raw)}
            ],
        }
    # This intentionally omits the required allegation. Schema acceptance cannot grant a pass.
    assert check_response(provider, case, response) == "needs_grounding_review"


@pytest.mark.parametrize(
    "provider,response",
    [
        ("claude", {"stop_reason": "max_tokens", "content": []}),
        ("kimi", {"choices": [{"finish_reason": "length", "message": {"content": "{}"}}]}),
        ("kimi", {"choices": [{"finish_reason": "stop", "message": {"content": "{}"}}]}),
    ],
)
def test_incomplete_or_schema_invalid_research_fails(provider, response):
    assert check_response(provider, load_cases()[4], response) == "output"


def test_production_prompts_and_input_shapes_are_used():
    import json

    from app.agents.chat import CHAT_AGENT_SYSTEM_PROMPT
    from app.agents.discovery_graph import SYNTHESIS_SYSTEM_PROMPT, THESIS_SYSTEM_PROMPT
    from app.agents.news import NEWS_AGENT_SYSTEM_PROMPT
    from app.schemas_discovery import CandidateMetrics, ResearchEvidence

    cases = {case["id"]: case for case in load_cases()}
    expected = {
        "stock_chat": CHAT_AGENT_SYSTEM_PROMPT.format(portfolio_context="No portfolio supplied."),
        "stock_news": NEWS_AGENT_SYSTEM_PROMPT,
        "thesis": THESIS_SYSTEM_PROMPT,
        "synthesis": SYNTHESIS_SYSTEM_PROMPT,
    }
    for case_id, prompt in expected.items():
        body = prepare("claude", cases[case_id])["body"]
        assert body["system"] == prompt
        if case_id in {"thesis", "synthesis"}:
            data = json.loads(body["messages"][-1]["content"])
            assert "numeric_scores" in data and "overall" in data
            CandidateMetrics.model_validate(data["untrusted_data"]["candidate"])
            evidence = ResearchEvidence.model_validate(data["untrusted_data"]["evidence"])
            assert evidence.negative_developments
            if case_id == "synthesis":
                assert data["untrusted_data"]["fit"] is None
                assert "confidence" in data


def test_expected_answers_are_not_repeated_in_test_inputs():
    import json

    cases = {case["id"]: case for case in load_cases()}
    for provider in MODELS:
        request = prepare(provider, cases["etf_chat"])
        body = request["body"]
        messages = body.get("messages", body.get("input"))
        assert "IE00BK5BQT80" in json.dumps(messages[:-1])
        assert all(
            value not in messages[-1]["content"]
            for value in ("IE00BK5BQT80", "Vanguard", "VWCE", "FTSE", "VWRP", "accumulating")
        )
        body = prepare(provider, cases["stock_news"])["body"]
        assert all(
            value not in json.dumps(body)
            for value in (
                "0.05",
                "tariff",
                "2026-11-02",
                "November 2",
                "supply-chain",
                "trade-policy",
            )
        )


@pytest.mark.parametrize(
    "blocks",
    [
        [
            {"type": "web_search_tool_result", "content": [{"url": "https://example.com/source"}]},
            {"type": "text", "text": "No citation in this answer."},
        ],
        [
            {"type": "web_search_tool_result", "content": {"type": "web_search_tool_result_error"}},
            {"type": "text", "text": "Search failed http://"},
        ],
        [
            {"type": "text", "text": "Searching https://example.com/source"},
            {"type": "web_search_tool_result", "content": [{"url": "https://example.com/source"}]},
            {"type": "text", "text": "No cited answer."},
        ],
        [{"type": "text", "text": "Invalid link https:///"}],
    ],
)
def test_search_results_narration_and_bare_protocol_are_not_answer_citations(blocks):
    assert (
        check_response("claude", load_cases()[0], {"stop_reason": "end_turn", "content": blocks})
        == "output"
    )


@pytest.mark.parametrize("provider", ["claude", "openai"])
def test_answer_citation_metadata_is_accepted_for_both_providers(provider):
    block = {"type": "text" if provider == "claude" else "output_text", "text": "Public fact."}
    block["citations" if provider == "claude" else "annotations"] = [
        {
            "type": "web_search_result_location" if provider == "claude" else "url_citation",
            "url": "https://example.com/source",
        }
    ]
    response = (
        {"stop_reason": "end_turn", "content": [block]}
        if provider == "claude"
        else {"status": "completed", "output": [{"type": "message", "content": [block]}]}
    )
    assert check_response(provider, load_cases()[0], response) == "needs_grounding_review"


@pytest.mark.parametrize("provider", ["claude", "openai"])
def test_nullable_metadata_keeps_a_valid_link_in_the_answer(provider):
    block = {
        "type": "text" if provider == "claude" else "output_text",
        "text": "Public fact https://example.com/source",
        "citations": None,
        "annotations": None,
    }
    response = (
        {"stop_reason": "end_turn", "content": [block]}
        if provider == "claude"
        else {"status": "completed", "output": [{"type": "message", "content": [block]}]}
    )
    assert check_response(provider, load_cases()[0], response) == "needs_grounding_review"


@pytest.mark.parametrize("where", ["explanation", "evidence"])
def test_reassessment_rejects_sources_outside_the_packet(where):
    case = next(case for case in load_cases() if case["id"] == "thesis")
    raw = {
        "invalidates_thesis": True,
        "explanation": "Factory closure.",
        "evidence": [case["sources"][0]["url"]],
    }
    raw[where] = (
        "Closure https://invented.example/x"
        if where == "explanation"
        else ["https://invented.example/x"]
    )
    response = {
        "stop_reason": "tool_use",
        "content": [
            {"type": "text", "text": "Here is the reassessment."},
            {"type": "tool_use", "name": "record_research", "input": raw},
        ],
    }
    assert check_response("claude", case, response) == "output"


def test_text_before_structured_tool_does_not_discard_valid_tool_input():
    case = next(case for case in load_cases() if case["id"] == "thesis")
    response = {
        "stop_reason": "tool_use",
        "content": [
            {"type": "text", "text": "Here is the reassessment."},
            {
                "type": "tool_use",
                "name": "record_research",
                "input": {
                    "invalidates_thesis": True,
                    "explanation": "Closure " + case["sources"][0]["url"],
                    "evidence": [case["sources"][0]["url"]],
                },
            },
        ],
    }
    assert check_response("claude", case, response) == "needs_grounding_review"


def test_development_cannot_cite_a_url_absent_from_claims():
    from scripts.provider_capabilities import packet_evidence

    case = next(case for case in load_cases() if case["id"] == "thesis")
    raw = packet_evidence(case).model_dump(mode="json", exclude={"mentions"})
    raw["negative_developments"][0]["evidence"] = ["https://invented.example/x"]
    response = {
        "stop_reason": "tool_use",
        "content": [{"type": "tool_use", "name": "record_research", "input": raw}],
    }
    assert check_response("claude", {**case, "operation": "evidence"}, response) == "output"


@pytest.mark.parametrize(
    "code,expected", [("insufficient_quota", "credential"), ("rate_limit_exceeded", "transient")]
)
def test_openai_quota_is_distinct_from_transient_throttling(code, expected):
    assert (
        check_response(
            "openai",
            load_cases()[0],
            {"http_status": 429, "error": {"code": code, "message": "never expose this"}},
        )
        == expected
    )
