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
