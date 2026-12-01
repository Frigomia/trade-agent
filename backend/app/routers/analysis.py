import asyncio
import logging
import math
import uuid
from datetime import UTC, datetime
from decimal import Decimal
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import update
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app import claude_keys
from app.agents.jobs import (
    MAX_RUN_TICKERS,
    AnalysisAlreadyRunning,
    create_job,
    default_ticker_infos,
    get_job_status,
    run_job,
)
from app.agents.market_data import fetch_currency, fetch_quote_and_history
from app.auth.deps import CurrentUser, get_current_user, get_user_db
from app.background import make_task_tracker
from app.claude_keys import require_claude_key
from app.discovery.withdrawal import successor_id, withdrawal_for
from app.fx import SUBUNITS, minor_unit
from app.models import Holding, Recommendation, WatchlistItem
from app.rate_limit import rate_limiter
from app.schemas import DismissIn, RecommendationOut, Ticker
from app.usage import check_monthly_usage, refund_usage

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/analysis", tags=["analysis"], dependencies=[Depends(get_current_user)])

_track_background_task = make_task_tracker("analysis")


QUOTE_LIMIT_PER_MINUTE = 30  # per user, per route: these routes fan out to yfinance


class AnalysisRunIn(BaseModel):
    tickers: list[Ticker] | None = Field(default=None, max_length=MAX_RUN_TICKERS)

    @field_validator("tickers")
    @classmethod
    def _drop_duplicates(cls, tickers: list[str] | None) -> list[str] | None:
        # dict keys are unique and keep insertion order, so this removes repeats in order
        return list(dict.fromkeys(tickers)) if tickers is not None else None


@router.post(
    "/run",
    status_code=202,
    dependencies=[
        Depends(require_claude_key),
        Depends(rate_limiter("analysis_run", limit=5)),
        Depends(check_monthly_usage("analysis_run")),
    ],
)
async def run_analysis(
    payload: AnalysisRunIn,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_user_db),
) -> dict[str, str]:
    client = await run_in_threadpool(claude_keys.resolve_client, db, user.id, user.role)
    # The queries are synchronous, so they run in a worker thread to keep the event loop free.
    ticker_infos = await run_in_threadpool(_build_ticker_infos, db, user.id, payload.tickers)
    try:
        job_id = await create_job(user.id, ticker_infos)
    except AnalysisAlreadyRunning:
        # The monthly-usage dependency already counted this call; a refused run must not cost one.
        await refund_usage("analysis_run", str(user.id))
        raise HTTPException(
            status_code=409,
            detail="An analysis is already running. Wait for it to finish, then start another.",
        ) from None
    task = asyncio.create_task(run_job(job_id, user.id, ticker_infos, client=client))
    _track_background_task(task)
    return {"job_id": job_id}


def _build_ticker_infos(
    db: Session, user_id: uuid.UUID, tickers: list[str] | None
) -> list[dict[str, Any]]:
    ticker_infos: list[dict[str, Any]]
    if tickers:
        holdings = {h.ticker: h for h in db.query(Holding).filter_by(user_id=user_id)}
        watchlist = {w.ticker: w for w in db.query(WatchlistItem).filter_by(user_id=user_id)}
        ticker_infos = []
        for ticker in tickers:
            if ticker in holdings:
                ticker_infos.append(
                    {"ticker": ticker, "asset_type": holdings[ticker].asset_type, "is_held": True}
                )
            elif ticker in watchlist:
                ticker_infos.append(
                    {
                        "ticker": ticker,
                        "asset_type": watchlist[ticker].asset_type,
                        "is_held": False,
                    }
                )
            else:
                raise HTTPException(status_code=404, detail=f"Unknown ticker: {ticker}")
    else:
        ticker_infos = default_ticker_infos(db, user_id)
    return ticker_infos


@router.get("/run/{job_id}")
async def get_run_status(
    job_id: str, user: CurrentUser = Depends(get_current_user)
) -> dict[str, Any]:
    status = await get_job_status(job_id, user.id)
    if status is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return status


async def _quote_for_ticker(ticker: str) -> tuple[float, float | None] | None:
    try:
        data = await fetch_quote_and_history(ticker)
    except Exception as exc:
        logger.warning("Live quote fetch failed for %s: %s", ticker, type(exc).__name__)
        return None
    price = data.get("price")
    if price is None or not math.isfinite(price):
        return None
    closes = data.get("closes") or []
    change_pct: float | None = None
    if len(closes) >= 2 and math.isfinite(closes[-1]) and math.isfinite(closes[-2]) and closes[-2]:
        change_pct = (closes[-1] - closes[-2]) / closes[-2] * 100
    return price, change_pct


def _attach_names(db: Session, user_id: uuid.UUID, recs: list[RecommendationOut]) -> None:
    """Fill each recommendation's company name from its discovery idea, else from the holding."""
    unnamed = {r.ticker for r in recs if r.idea is None}  # an idea carries its own name
    held = (
        dict(
            db.query(Holding.ticker, Holding.name)
            .filter(Holding.user_id == user_id, Holding.ticker.in_(unnamed))
            .all()
        )
        if unnamed
        else {}
    )
    for rec in recs:
        rec.name = rec.idea.name if rec.idea is not None else held.get(rec.ticker)


async def _attach_live_quotes(
    recs: list[RecommendationOut], statuses: tuple[str, ...] = ("PENDING",)
) -> None:
    """Mutates rows of the given statuses in place with a live price/day-change; everything else,
    and any row whose fetch fails, is left at the schema's None default — degrading quietly rather
    than ever failing the request over a flaky quote."""
    wanted = [r for r in recs if r.status in statuses]
    tickers = {r.ticker for r in wanted}
    if not tickers:
        return
    results = await asyncio.gather(*(_quote_for_ticker(t) for t in tickers))
    quotes = dict(zip(tickers, results, strict=True))
    for rec in wanted:
        quote = quotes.get(rec.ticker)
        if quote is not None:
            rec.current_price, rec.price_change_pct = quote


# Majors a quote can be a subunit of (GBP for pence): a snapshot saved in one of these may still
# be quoted in the subunit, so the provider is asked. Every other currency is quoted as stored.
_SUBUNIT_MAJORS = frozenset(major for major, _ in SUBUNITS.values())
DECIDED_STATUSES = ("APPROVED", "REJECTED", "SUPERSEDED")


async def _price_in_major_unit(rec: RecommendationOut) -> None:
    """A discovery idea stores its price in the major unit (pounds), but the live quote is in the
    provider's own (pence for London). Converts the quote so the two compare. The snapshot only
    keeps the major unit, so for a currency that can be quoted in a subunit (or an unknown one)
    the unit comes from the provider; any other currency is quoted as stored, with no lookup.
    When the unit cannot be read the price is withheld (None): a pence price shown as pounds
    would be 100 times too high, and the screen falls back to the saved quote."""
    if rec.current_price is None or rec.source != "discovery" or rec.idea is None:
        return
    currency = rec.idea.snapshot.currency if rec.idea.snapshot else None
    if currency is not None and currency not in SUBUNITS and currency not in _SUBUNIT_MAJORS:
        return
    if currency not in SUBUNITS:
        try:
            currency = await fetch_currency(rec.ticker)
        except Exception as exc:
            logger.warning("Currency lookup failed for %s: %s", rec.ticker, type(exc).__name__)
            currency = None
        if currency is None:
            rec.current_price = None
            return
    _, factor = minor_unit(currency)
    rec.current_price = float(Decimal(str(rec.current_price)) * factor)


def _load_recommendations(
    db: Session, user_id: uuid.UUID, status: str | None
) -> list[RecommendationOut]:
    query = db.query(Recommendation).filter_by(user_id=user_id)
    if status:
        query = query.filter_by(status=status)
    outs = [RecommendationOut.model_validate(r) for r in query.all()]
    _attach_names(db, user_id, outs)
    # Rows are copied out; release the pooled connection before awaiting live quotes, which can
    # take seconds (retries) during a yfinance outage.
    db.close()
    return outs


@router.get(
    "/recommendations",
    response_model=list[RecommendationOut],
    dependencies=[Depends(rate_limiter("recommendations", limit=QUOTE_LIMIT_PER_MINUTE))],
)
async def list_recommendations(
    status: str | None = None,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_user_db),
) -> list[RecommendationOut]:
    outs = await run_in_threadpool(_load_recommendations, db, user.id, status)
    await _attach_live_quotes(outs)
    return outs


def _load_recommendation(
    db: Session, user_id: uuid.UUID, recommendation_id: int
) -> RecommendationOut:
    rec = db.query(Recommendation).filter_by(id=recommendation_id, user_id=user_id).one_or_none()
    if rec is None:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    out = RecommendationOut.model_validate(rec)
    _attach_names(db, user_id, [out])
    out.successor_id = successor_id(db, rec)
    if out.successor_id is None:
        out.withdrawal = withdrawal_for(db, rec)  # None unless a superseded discovery idea
    db.close()  # as in _load_recommendations: don't hold the connection over the quote fetch
    return out


@router.get(
    "/recommendations/{recommendation_id}",
    response_model=RecommendationOut,
    dependencies=[Depends(rate_limiter("recommendation", limit=QUOTE_LIMIT_PER_MINUTE))],
)
async def get_recommendation(
    recommendation_id: int,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_user_db),
) -> RecommendationOut:
    out = await run_in_threadpool(_load_recommendation, db, user.id, recommendation_id)
    # Pending rows, and ideas of any status (their page shows the price since it was issued); a
    # decided or replaced manual row shows no price, so it costs no quote fetch.
    statuses = ("PENDING", *DECIDED_STATUSES) if out.source == "discovery" else ("PENDING",)
    await _attach_live_quotes([out], statuses)
    await _price_in_major_unit(out)
    return out


@router.post("/recommendations/{recommendation_id}/approve", response_model=RecommendationOut)
def approve_recommendation(
    recommendation_id: int,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_user_db),
) -> Recommendation:
    return _set_recommendation_status(db, user.id, recommendation_id, "APPROVED")


@router.post("/recommendations/{recommendation_id}/reject", response_model=RecommendationOut)
def reject_recommendation(
    recommendation_id: int,
    body: DismissIn | None = None,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_user_db),
) -> Recommendation:
    reason = (body.reason or "").strip() or None if body else None
    return _set_recommendation_status(db, user.id, recommendation_id, "REJECTED", reason)


def _set_recommendation_status(
    db: Session,
    user_id: uuid.UUID,
    recommendation_id: int,
    status: str,
    reason: str | None = None,
) -> Recommendation:
    # One conditional UPDATE: a PENDING row, or one holding the opposite decision (so a decision
    # can be reversed), of this user changes. SUPERSEDED rows and a repeat of the same decision
    # match nothing, and a decision racing a re-run that supersedes the row cannot overwrite it.
    opposite = "REJECTED" if status == "APPROVED" else "APPROVED"
    try:
        rec = db.scalars(
            update(Recommendation)
            .where(
                Recommendation.id == recommendation_id,
                Recommendation.user_id == user_id,
                Recommendation.status.in_(("PENDING", opposite)),
            )
            .values(status=status, reviewed_at=datetime.now(UTC), dismissal_reason=reason)
            .returning(Recommendation)
        ).one_or_none()
        if rec is None:
            exists = (
                db.query(Recommendation.id)
                .filter_by(id=recommendation_id, user_id=user_id)
                .one_or_none()
            )
            if exists is None:
                raise HTTPException(status_code=404, detail="Recommendation not found")
            raise HTTPException(
                status_code=409, detail="This recommendation was already decided or replaced."
            )
        db.commit()
    except Exception:
        db.rollback()
        raise
    return rec
