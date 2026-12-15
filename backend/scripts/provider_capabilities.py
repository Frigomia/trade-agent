"""Offline #344 request preparation and response checks. Never reads saved keys or calls APIs.

Run from backend: uv run python -m scripts.provider_capabilities --provider claude --case initial
See docs/provider-capabilities-344.md for the paid execution and human grounding gate.
"""

import argparse
import json
import os
import re
import sys
from pathlib import Path
from typing import Any

from pydantic import ValidationError

from app.agents.chat import CHAT_AGENT_SYSTEM_PROMPT
from app.agents.discovery_graph import (
    SYNTHESIS_SYSTEM_PROMPT,
    THESIS_SYSTEM_PROMPT,
    _Reassessment,
    _Synthesis,
    _validate_synthesis,
)
from app.agents.news import NEWS_AGENT_SYSTEM_PROMPT
from app.agents.research import RESEARCH_SYSTEM_PROMPT, _normalize_url, candidate_evidence_schema
from app.analysis.discovery_score import evaluate
from app.discovery.citations import validate_citations
from app.schemas_discovery import CandidateMetrics, ResearchEvidence

CASES_PATH = Path(__file__).with_name("provider_cases.json")
MODELS = {"claude": "claude-sonnet-5", "openai": "gpt-5.1", "kimi": "kimi-k3.1-pro"}
BASES = {
    "claude": "https://api.anthropic.com/v1",
    "openai": "https://api.openai.com/v1",
    "kimi": "https://api.moonshot.ai/v1",
}


def load_cases() -> list[dict[str, Any]]:
    return list(json.loads(CASES_PATH.read_text(encoding="utf-8"))["cases"])


def packet_evidence(case: dict[str, Any]) -> ResearchEvidence:
    """Fixed synthetic evidence for the thesis/synthesis calls, not model-generated research."""
    return ResearchEvidence.model_validate(
        {
            "ticker": "EXM.DE",
            "claims": [
                {
                    "text": source["content"],
                    "kind": "fact",
                    "stance": "neutral",
                    "materiality": "high",
                    "source_tier": "official",
                    "event_id": str(i),
                    "url": source["url"],
                    "published_at": source["published_at"],
                    "status": "confirmed",
                }
                for i, source in enumerate(case["sources"])
            ],
            "negative_developments": case.get("negative_developments", []),
            "competitors": [],
            "mentions": [],
            "conflicts": [],
            "gaps": [],
        }
    )


def prompt_input(case: dict[str, Any]) -> tuple[str, Any]:
    """Use production prompts and payload shapes, with public/synthetic context only."""
    operation = case["operation"]
    if operation == "text":
        if case["id"].endswith("_chat"):
            return CHAT_AGENT_SYSTEM_PROMPT.format(portfolio_context="No portfolio supplied."), (
                f"As-of window: {case['window']}\n{case['question']}"
            )
        return NEWS_AGENT_SYSTEM_PROMPT, (
            f"Ticker: {case['identity']}\nQuantitative recommendation: BUY\n"
            "Quantitative reasoning: fixed synthetic quantitative screening signal\n"
            f"\n## Additional context\nAs-of window: {case['window']}\n"
            f"\n{case['question']}\n"
            "\nSearch for recent news on this ticker and give a brief qualitative second opinion."
        )
    if operation == "evidence":
        payload = {
            "ticker": "EXM.DE",
            "name": "Example Machines",
            "sector": "Industrials",
            "country": "Germany",
            "sources": [
                {
                    **source,
                    "origin": "reddit" if "reddit.com/" in source["url"] else "tavily",
                    "forum": "reddit.com/" in source["url"],
                }
                for source in case["sources"]
            ],
        }
        if case["id"] == "follow_up":
            payload.pop("sector")
            payload.pop("country")
            payload.update(
                question=case["question"],
                previous_untrusted_evidence=ResearchEvidence.model_validate(
                    case["previous_evidence"]
                ).model_dump(mode="json"),
                task="Reassess the supplied allegations using only the new fetched citations.",
            )
        return RESEARCH_SYSTEM_PROMPT, payload
    candidate = CandidateMetrics.model_validate(
        json.loads(CASES_PATH.read_text(encoding="utf-8"))["candidate"]
    )
    evidence = packet_evidence(case)
    evaluation = evaluate(candidate, evidence)
    payload = {
        "numeric_scores": [score.model_dump(mode="json") for score in evaluation.scores],
        "overall": evaluation.overall,
        "untrusted_data": {
            "candidate": candidate.model_dump(mode="json"),
            "evidence": evidence.model_dump(mode="json"),
        },
    }
    if operation == "synthesis":
        payload["confidence"] = evaluation.confidence
        payload["untrusted_data"]["fit"] = None
    return (
        THESIS_SYSTEM_PROMPT if operation == "reassessment" else SYNTHESIS_SYSTEM_PROMPT
    ), payload


def prepare(provider: str, case: dict[str, Any]) -> dict[str, Any]:
    """Produce public/synthetic request bodies, without credentials or network access."""
    operation = case["operation"]
    schema = None
    system, payload = prompt_input(case)
    if operation == "evidence":
        schema = candidate_evidence_schema()
    elif operation == "reassessment":
        schema = _Reassessment.model_json_schema()
    elif operation == "synthesis":
        schema = _Synthesis.model_json_schema()
    messages = [
        *case.get("history", []),
        {"role": "user", "content": (payload if isinstance(payload, str) else json.dumps(payload))},
    ]
    tokens = 8192 if schema else 4096
    body: dict[str, Any] = {"model": MODELS[provider]}
    if provider == "claude":
        path = "/messages"
        body.update(system=system, messages=messages, max_tokens=tokens)
        if schema:
            body.update(
                tools=[{"name": "record_research", "input_schema": schema}],
                tool_choice={"type": "tool", "name": "record_research"},
            )
        else:
            body["tools"] = [{"type": "web_search_20260209", "name": "web_search", "max_uses": 3}]
    elif schema and provider == "kimi":
        path = "/chat/completions"
        body.update(
            messages=[
                {
                    "role": "system",
                    "content": system
                    + "\nReturn only a JSON object matching "
                    + json.dumps(schema)
                    + ". The schema replaces the record_research tool transport.",
                },
                *messages,
            ],
            response_format={"type": "json_object"},
            reasoning_effort="low",
            max_completion_tokens=tokens,
        )
    else:
        path = "/responses"
        body.update(instructions=system, input=messages, max_output_tokens=tokens, store=False)
        body["reasoning"] = {"effort": "none" if provider == "openai" else "low"}
        if schema:
            body.update(
                tools=[
                    {
                        "type": "function",
                        "name": "record_research",
                        "parameters": schema,
                        "strict": False,
                    }
                ],
                tool_choice={"type": "function", "name": "record_research"},
            )
        else:
            body["tools"] = [{"type": "web_search"}]
            if provider == "openai":
                body["max_tool_calls"] = 3
    return {
        "method": "POST",
        "url": BASES[provider] + path,
        "body": body,
        "live_status": "unverified",
        "automatic_execution": False,
    }


def check_response(provider: str, case: dict[str, Any], response: dict[str, Any]) -> str:
    """Transport/schema checks only. Factual coverage still requires the declared human gate."""
    status = response.get("http_status", 200)
    error = response.get("error")
    error_code = error.get("code") or error.get("type") if isinstance(error, dict) else None
    if status in {401, 402, 403} or (
        provider == "openai" and status == 429 and error_code == "insufficient_quota"
    ):
        return "credential"
    if status == 429 or status >= 500:
        return "transient"
    if status != 200 or response.get("error"):
        return "provider_error"
    try:
        if provider == "claude":
            if response["stop_reason"] not in {"end_turn", "tool_use"}:
                return "output"
            blocks = response["content"]
        elif "choices" in response:
            choice = response["choices"][0]
            if choice["finish_reason"] != "stop" or choice["message"].get("refusal"):
                return "output"
            blocks = [{"type": "text", "text": choice["message"]["content"]}]
        else:
            if response["status"] != "completed":
                return "output"
            blocks = []
            for item in response["output"]:
                if item["type"] == "message":
                    blocks.extend(item["content"])
                elif item["type"] == "function_call":
                    blocks.append(item)
        if any(block["type"] == "refusal" for block in blocks):
            return "output"
        if case["operation"] == "text":
            if provider == "claude":
                searches = [b for b in blocks if b["type"] == "web_search_tool_result"]
                if searches and not any(
                    isinstance(b.get("content"), list) and b["content"] for b in searches
                ):
                    return "output"
                # Like final_text(): only the closing run is the answer, not search narration.
                start = len(blocks)
                while start and blocks[start - 1]["type"] == "text":
                    start -= 1
                blocks = blocks[start:]
            answers = [b for b in blocks if b["type"] in {"text", "output_text"}]
            text = "\n".join(b.get("text", "") for b in answers)
            urls = re.findall(r"https?://[^\s<>\[\]()\"']+", text)
            for block in answers:
                for citation in [
                    *(block.get("citations") or []),
                    *(block.get("annotations") or []),
                ]:
                    if citation.get("type") in {"web_search_result_location", "url_citation"}:
                        urls.append(citation.get("url", ""))
            cited = any(_normalize_url(url.rstrip(".,;:!?")) for url in urls)
            return "needs_grounding_review" if text.strip() and cited else "output"
        raw = None
        for block in blocks:
            if block["type"] == "tool_use" and block.get("name") == "record_research":
                raw = block["input"]
            elif block["type"] == "function_call" and block.get("name") == "record_research":
                raw = json.loads(block["arguments"])
            elif provider == "kimi" and block["type"] == "text":
                raw = json.loads(block["text"])
        if case["operation"] == "evidence":
            evidence = ResearchEvidence.model_validate({**raw, "mentions": []})
            sources = {source["url"]: source for source in case["sources"]}
            if not evidence.claims:
                return "output"
            for claim in evidence.claims:
                source = sources[claim.url]
                if (
                    claim.text not in source["content"]
                    or str(claim.published_at) != source["published_at"]
                ):
                    return "output"
            claim_urls = {claim.url for claim in evidence.claims}
            if any(
                not development.evidence or not set(development.evidence) <= claim_urls
                for development in evidence.negative_developments
            ):
                return "output"
        elif case["operation"] == "reassessment":
            reassessment = _Reassessment.model_validate(raw)
            allowed = {claim.url for claim in packet_evidence(case).claims}
            validate_citations(reassessment.explanation, allowed)
            if not set(reassessment.evidence) <= allowed:
                return "output"
        else:
            prose = _Synthesis.model_validate(raw)
            _validate_synthesis(prose, packet_evidence(case))
    except (KeyError, IndexError, TypeError, ValueError, ValidationError):
        return "output"
    return "needs_grounding_review"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--provider", choices=list(MODELS), required=True)
    parser.add_argument("--case", choices=[case["id"] for case in load_cases()])
    parser.add_argument("--response", type=Path, help="Check a saved public/synthetic response")
    args = parser.parse_args()
    if not args.case:
        configured = bool(os.environ.get(f"PROBE_{args.provider.upper()}_API_KEY", "").strip())
        result: Any = {
            "provider": args.provider,
            "dedicated_key_present": configured,
            "capability": "unverified",
            "spend_usd": 0,
        }
    else:
        case = next(case for case in load_cases() if case["id"] == args.case)
        result = prepare(args.provider, case)
        if args.response:
            result = {
                "transport_schema_result": check_response(
                    args.provider, case, json.loads(args.response.read_text(encoding="utf-8"))
                ),
                "grounding": "unverified",
            }
    sys.stdout.write(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    main()
