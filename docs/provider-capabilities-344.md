# Provider feasibility checkpoint (#344)

Prepared 2026-12-01 against master `39995d6`. **Not a completed capability verification or
production integration decision.** No paid calls were authorized or made in this checkpoint.
No saved user key was read. Dedicated credentials and a cost reservation are prerequisites
for execution. #344 and parent #342 remain open; OpenAI and Kimi remain unexposed.
Existing Claude features and production defaults are unchanged.

## Current behavior that adapters must preserve

| Consumer / owner | Required operation and invariants |
| --- | --- |
| `routers/chat.py` → `agents/chat.py::run_chat` | User client resolved once; admin without a saved key alone uses server fallback. Last 20 messages, oldest first; no initial assistant-only turn. Portfolio/preferences and optional owned idea digest are background data. Final markdown text with usable source URLs; no planning/thinking text. 409 reconnect for unusable user key. 4096 output tokens, native `web_search_20260209`, max 5 searches. |
| `agents/graph.py::news_agent` → `agents/news.py` | Qualitative opinion only for actionable deterministic recommendations. Never recompute scores or change action. 4096 output tokens, same native search, max 3. Failure keeps recommendation with null opinion; credential rejection flags only the key actually used (#348). |
| `agents/research.py::research_candidate` / `follow_up_candidate` | Owner-paid Tavily retrieval before extraction. Four initial queries; one follow-up total. Five results/query, content capped at 1500 characters/source. Exact supplied source URLs, verbatim excerpts, source/publication dates, authority, forum status, conflicts, gaps. Existing `_evidence` sanitizer still owns provenance and trusted status. Extraction uses `candidate_evidence_schema()` (ResearchEvidence without mentions), not a new schema. |
| `agents/discovery_graph.py::thesis_check` | `_Reassessment`: strict boolean, bounded explanation, cited URLs. Code, not model, verifies corroboration and decides exclusion. Failed reassessment retains idea and marks uncertainty. |
| `agents/discovery_graph.py::synthesize` | `_Synthesis`, including required nullable fields; `_validate_synthesis` and dated-catalyst checks remain. No numeric scores, identity or eligibility supplied by model. Generic/schema-only prose is insufficient if material evidence is omitted. |
| Daily global mentions | Server-owned fixed theme retrieval; existing mentions schema and TypeAdapter validation. Separate from user-paid candidate work. No silent fallback for user work. |
| `discovery/jobs.py`, `company_jobs.py`, `scheduled.py` | Immutable resolved user client for whole job. Shared per-user active claim, monthly reservation/refund, timeout, cancellation and ownership/persistence checks remain outside model adapters. Company requires completed cited synthesis, not paid quant-only fallback. Global mentions are explicitly server-owned. |

User clients currently have 180-second request timeout and 2 SDK retries. Structured `_extract`
overrides to 60 seconds and zero retries, with 8192 output tokens; rejects truncated/missing
tool input. Search HTTP timeout is 15 seconds. Company free preflight is 120 seconds, paid
scan/company section 900 seconds; scheduled runs also enforce their remaining command budget.
Do not silently expand these bounds. Transient retries must remain charged to the same probe
budget and fit the caller's deadline. Existing Anthropic server singleton uses SDK defaults;
record that baseline difference rather than claiming every call already has the user bounds.

The production Tavily cap is owner-wide and atomic in Redis (200 attempts/day by default).
Candidate, follow-up and daily-theme searches all claim before HTTP. Adapter work must not
bypass it. Production request-count quota is separate from actual provider/search billing.

## Documentation-backed candidate configurations

These are concrete **probe targets**, not demonstrated implementations. Model listing or
successful credential validation proves neither model invocation nor search entitlement.

| Provider | API and model | Structured transport | Chat/news search and thinking | Credential |
| --- | --- | --- | --- | --- |
| Claude baseline | `https://api.anthropic.com/v1/messages`, `claude-sonnet-5` (repository default) | Existing forced `record_research` tool; validate input with existing Pydantic contracts | Existing `web_search_20260209`; baseline omits thinking/effort settings. Record resolved model and actual usage on execution. | Dedicated Anthropic Console API key; not Claude subscription or another user's saved key |
| OpenAI candidate | `https://api.openai.com/v1/responses`, `gpt-5.1` | Function call `record_research`, `strict:false`, existing JSON schema; Pydantic remains mandatory. Avoid lossy schema rewriting to satisfy the strict-schema subset. | Hosted `web_search`, `max_tool_calls:3` for preliminary cases; `reasoning.effort:none`; `store:false`. Production chat must retain its 5-search limit. | Dedicated OpenAI API project key; ChatGPT subscription is not API credit |
| Kimi candidate | `https://api.moonshot.ai/v1/chat/completions` for extraction; `/responses` for text; `kimi-k3.1-pro` | Documented JSON-object mode with full existing schema in prompt, then Pydantic validation; JSON mode alone does not ensure schema adherence. | Hosted Responses `web_search`; low reasoning effort. K3.1 thinking is always on. Exact cross-endpoint settings, citation return format and hard search bound require live proof. | Dedicated international Moonshot/Kimi API key; neither Kimi membership nor Kimi Code credentials |

Current Kimi docs list `kimi-k2.5` as deprecated. Do not select it from older examples.
Kimi's Responses search is documented, but the inspected API page does not document
`max_tool_calls`. **Kimi hosted search is no-go for paid execution until a billable upper bound
is established.** Smallest alternative experiment: bounded Formula search (one explicitly
dispatched fiber at a time, max 3, then a final no-tool completion) using the official
`moonshot/web-search:latest` declarations. Record whether encrypted results still yield auditable
URLs and sufficient coverage. This is provider-operated search, not an assumed revival of #323.
Do not replace it with Tavily chat retrieval without a separate coverage gate.

Official references checked on 2026-12-01:

- [Claude model catalog](https://platform.claude.com/docs/en/models/overview),
  [search and billing](https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool),
  [token/tool prices](https://platform.claude.com/docs/en/about-claude/pricing).
- [GPT-5.1 API/tool support](https://developers.openai.com/api/docs/guides/latest-model?model=gpt-5.1),
  [Responses request contract](https://developers.openai.com/api/reference/resources/responses/methods/create),
  [web search](https://developers.openai.com/api/docs/guides/tools-web-search),
  [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs),
  [pricing](https://developers.openai.com/api/docs/pricing) (recheck exact rates before spending).
- [Kimi supported/deprecated models](https://platform.kimi.ai/docs/models),
  [K3.1 settings](https://platform.kimi.ai/docs/guide/kimi-k3-1-pro-quickstart),
  [JSON mode](https://platform.kimi.ai/docs/guide/use-json-mode-feature-of-kimi-api),
  [Responses](https://platform.kimi.ai/docs/api/responses),
  [official Formula tools](https://platform.kimi.ai/docs/guide/use-official-tools),
  [model billing](https://platform.kimi.ai/docs/pricing/chat),
  [search billing](https://platform.kimi.ai/docs/pricing/websearch).

Claude's existing `models.list` connection check costs no model tokens; it is only a credential
preflight. For OpenAI/Kimi prefer a documented non-generating model-list/check endpoint after
confirming its current billing and credential type. No model-list call has been made here.
Paid message generation and search access must be verified separately; never promise a free
full capability check. A missing credential is unverified, not a negative capability result.

Claude documents search at USD 10/1000 searches plus model tokens for retrieved content.
OpenAI hosted search charges tool calls plus search-content/model tokens; Kimi search is also
billed separately from inference. Current numeric Kimi price tables were not available in the
retrieved documentation text. Do not guess rates from old K2 pricing. Obtain the actual model,
cache-write, reasoning and search rates from the owner's console before reservation.

## Small shared contract for #345 / #346

Keep LangGraph, context builders, deterministic evaluation, storage, quota and search ownership.
Provisional direction: direct adapters. Reuse Anthropic SDK and installed `httpx` for the two
other HTTP APIs; no LangChain provider package or additional dependency is justified by the
offline evidence. Finalize only after the actual configurations pass this checkpoint. The probe
is not an adapter implementation and is not imported by the application.

Two operations suffice:

1. `structured(snapshot, system, data, result_type, deadline)` returns a complete validated
   `ResearchEvidence`, `_Reassessment`, `_Synthesis` or the existing mentions result.
   Provider syntax is private. Existing provenance, corroboration and catalyst validators still
   run in their responsible layer. Preserve refusal/truncation as errors, not empty success.
2. `text(snapshot, system, messages, search_limit, deadline)` returns final markdown, citations
   `{url, title, start, end}` (offsets nullable where unavailable), and usage. Search required by
   the task cannot silently disappear. Native tool results/thinking are not final answer text.
   Render citations as usable links without changing today's public REST string contracts.

Usage fields: input/output/cache-read/cache-write/reasoning token counts and search attempts;
unavailable fields are null, not zero. Preserve provider/model and attempt identity for costs.
Application run quotas remain in their current layer.

Normalized errors: `credential` (missing, invalid, revoked, denied or documented billing
rejection), `transient` (timeout, network, rate limit, service outage), `output` (refusal,
truncation, missing completion, bad schema/citations), `provider_error` (other non-retryable
request/configuration errors). Use stable fixed messages/codes; never persist raw exception
text/headers/bodies. Only credential errors for the matching user snapshot can flag a saved
credential; server failures never mutate user credential state. No blanket classification of
every 400 as a key error. A provider with an unresolved behavior remains disabled.

Resolved identity is immutable `{provider_id, configured_model_id, credential_source:user|server,
credential_revision}`. The opaque revision is scoped to source/user; #346 owns construction and
replacement/re-save/switch lifecycle. Key and actual client live backend-only, excluded from
serialization, traces, logs and queued metadata. A job keeps its original snapshot across all
nodes; it cannot re-resolve to a replacement mid-job. #348's expected-key check is a prerequisite,
not a substitute for revisions on same-key re-saves and switching away/back.

## Frozen eight-case gate and reproducible offline probe

`backend/scripts/provider_cases.json` version 2 (2026-12-02) freezes the same identities,
questions, time windows, reference facts, required risks and insufficient-coverage rules for every provider, before
execution. Reuse this exact version in #347. Fixed extraction packets use explicitly synthetic
`.example` sources; never pretend these are real fetched pages. The live text cases use public
issuer references independently inspected on 2026-12-01:

- [Apple release](https://www.apple.com/newsroom/2026/11/apple-reports-fourth-quarter-results/):
  November 2 announcement for September 26 quarter-end; USD 114.5bn revenue and USD 0.05 EPS
  tariff-refund benefit. Risk disclosure is not evidence a new incident occurred.
- [Vanguard dated announcement](https://www.vanguard.co.uk/content/dam/intl/europe/documents/press-releases/uk-equity-etf-fee-reductions-press-release.pdf):
  September 30, 2025 announcement, October 7 effective fee cut from 0.22% to 0.19% for the
  unhedged FTSE All-World UCITS ETF. The historical window is intentional; today's fee differs.
  [Issuer identity/listings](https://www.vanguard.co.uk/professional/product/etf/equity/9679/IE00BK5BQT80)
  confirms accumulating share class, tracked index and trading/base currency distinctions.

Version 2 replaces the unexecuted version 1 after the #356 review. Chat/news/thesis/synthesis
now import their production system prompts, extraction retains its production prompt, and
structured requests use the production input shapes. Synthetic candidate/evidence records are
validated by existing models and numeric scores come from the deterministic evaluator. No real
portfolio is loaded. Expected facts, reference URLs and evaluator-only identities are never
added to the question; the ETF follow-up gets its identity only from conversation history.
The stock-news question withholds the expected announcement date, earnings benefit and named
risks, so repeating the question cannot satisfy those coverage checks.

Response checks inspect closing answer text and its citation metadata, never raw search-result
URLs or search narration. Tool-only structured providers ignore prose before tool input; only
Kimi's JSON transport parses message text. Reassessment prose/evidence and negative-development
URLs must stay within the supplied claim URLs. These are provenance checks, not a factual pass.
Explicit HTTP 402 and OpenAI 429 `insufficient_quota` map to credential errors; ordinary 429
throttling remains transient. Saved errors need only status and stable error code/type, never
raw provider messages.

From `backend/` (no network, no key needed):

```text
uv run python -m scripts.provider_capabilities --provider claude --case initial
uv run python -m scripts.provider_capabilities --provider openai --case stock_chat
uv run python -m scripts.provider_capabilities --provider kimi --case follow_up
uv run python -m scripts.provider_capabilities --provider openai --case stock_chat --response public-response.json
```

Omitting `--case` reports only presence of `PROBE_CLAUDE_API_KEY`, `PROBE_OPENAI_API_KEY` or
`PROBE_KIMI_API_KEY` in the process environment. It never outputs their values, loads saved keys
or validates credentials. These are isolated probe inputs, not new production settings.
The tool only prepares requests and checks saved public/synthetic responses; **it deliberately
has no paid execution command** while credential authorization and cost bounds are unresolved.
`needs_grounding_review` means transport/schema only, never a case pass. For HTTP failures,
provide `{http_status: <status>}`; do not save raw error bodies that might echo credentials.
Offline negative tests cover unusable-key statuses, outages/rate limits, truncation/refusal,
empty output and invalid schema. They are not evidence about live provider behavior.

For live execution after approval, use the generated public/synthetic requests and dedicated
keys from backend secret configuration. Keep response artifacts local until checked for secrets.
Use the real first ETF answer as the second turn's history, with exactly the frozen follow-up
question; preserve required provider continuation items backend-only. The prepared history is
an offline history-retention fixture, not evidence a first live turn succeeded. Record both
turns and their costs. Keep questions/reference facts fixed; actual retrieved pages can differ.

For every attempt append provider, endpoint, requested/returned model, thinking, fixture hash,
case/turn, UTC time, bounded token/tool settings, credential type (never value), timeout/retries,
reserved USD, actual usage/spend, source URLs and dated page facts, validation result, material
errors/omissions, and human reviewer verdict. Record failed attempts and retries; no cherry-picking.
Do not automatically fetch arbitrary response URLs: a reviewer inspects the actual public pages.

Before each paid model/search request, record owner authorization and reserve its documented
worst-case model + search + context + cache-write + reasoning cost against **one aggregate
USD 5 ceiling across all three providers** (or the lower approved ceiling). Count both ETF turns
and every retry. Token caps alone do not bound hosted-search input amplification. If that cannot
be bounded, or cumulative reservations plus the next request exceed the remaining ceiling,
stop without sending it. Unknown/failed-request cost retains its full reservation until reconciled.
No automatic retry. Request a revised ceiling if the eight cases cannot fit; never infer spending
permission from issue planning or from keys merely being present.

## Results (live execution pending)

U = unverified: dedicated authorized key, explicit spend approval and bounded pricing not
established. Offline request construction is tested; it does not change any U to a pass.

| Frozen case | Claude | OpenAI | Kimi |
| --- | --- | --- | --- |
| Stock chat, current event | U | U | U |
| ETF multi-turn identity / historical fee event | U | U | U |
| Stock holdings opinion / dated material risk | U | U | U |
| ETF holdings opinion / dated fund event | U | U | U |
| Initial evidence extraction | U | U | U |
| Follow-up / conflicting evidence | U | U | U |
| Thesis reassessment / adverse fact | U | U | U |
| Synthesis / exact risk and source retention | U | U | U |
| Preliminary decision | Unverified baseline; current features retained | Unverified; disabled | Unverified; disabled; hosted search bound unresolved |

Total live attempts: 0. Spend: USD 0. No provider has earned preliminary go.
Prior local validation: 2944 existing backend tests passed, including #348 regressions, and
300 affected tests passed after rebasing onto master 534099b (including 32 version-1 offline
probe tests). All 51 version-2 offline tests pass; offline tests use
`--noconftest` because they need no database or Redis.
Backend Ruff, formatting and mypy passed. Final caller review and independent security review
found no concrete issues. These checks do not establish live model/search capabilities.
Go requires 8/8 declared checks and zero material factual errors or material omissions under
#323's final severity rule: schema-only output or missing required news fails. This small gate
is feasibility evidence, not a general quality guarantee. Baseline Claude failures are follow-up
findings, not automatic removal of existing functionality. A new implementation must still pass
parity before replacement.

Next experiment after prerequisites: execute stock_chat once per eligible provider, inspect the
retrieved source and usage, then continue all eight cases within the shared reservation ledger.
For Kimi first establish a bounded native search path and exact rates. Final adapter selection,
live eight-case results, and provider go/no-go remain outstanding in #344; production rollout,
credential revisions and runtime replacement belong to #345/#346/#347.
