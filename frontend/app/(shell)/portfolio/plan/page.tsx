"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { useSearchParams } from "next/navigation";
import { Alert, Box, Button, Typography } from "@mui/material";
import { Check, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import type { PortfolioSummary } from "@/lib/api/portfolio-types";
import { formatAmount } from "@/lib/format";
import { AMOUNT_ERROR, DISCLAIMER, parseAmount, planSavedAt, plansDiffer, previewPlan, usePlans, type Plan } from "@/lib/plans";
import type { Preferences } from "@/lib/preferences";
import { useAction } from "@/lib/useAction";
import { useWhenActive } from "@/lib/useWhenActive";
import { PlanForm } from "@/components/plan/PlanForm";
import { PlanResult } from "@/components/plan/PlanResult";
import { OrdersSection } from "@/components/plan/OrdersSection";
import { OrdersView } from "@/components/plan/OrdersView";
import { PlanHistory } from "@/components/plan/PlanHistory";
import { PageHeader } from "@/components/shell/PageHeader";
import { PortfolioTabs } from "@/components/portfolio/PortfolioTabs";
import { Panel } from "@/components/ui/Panel";
import { PlanSkeleton } from "@/components/skeletons/PlanSkeleton";

const STEPS = [
  "Open Portfolio and edit a holding, or add a ticker to the watchlist.",
  "Fill in Target weight, for example 20% for a fund you want to be a fifth of the portfolio.",
  "Come back here and press Make plan.",
];

const stepBadge = {
  display: "flex",
  gap: 1.5,
  alignItems: "flex-start",
  fontSize: "0.8125rem",
  "&::before": {
    counterIncrement: "step",
    content: "counter(step)",
    flex: "none",
    width: 24,
    height: 24,
    borderRadius: "50%",
    display: "grid",
    placeItems: "center",
    fontSize: "0.75rem",
    fontWeight: 650,
    bgcolor: "var(--accent-wash)",
    color: "var(--accent)",
  },
} as const;

function hasTargets(summary: PortfolioSummary): boolean {
  return (
    summary.holdings.some((h) => (h.target_weight ?? 0) > 0) ||
    summary.watchlist.some((w) => (w.target_weight ?? 0) > 0)
  );
}

function NoTargets() {
  return (
    <Panel sx={{ p: { xs: "20px 16px", md: "28px" }, display: "flex", flexDirection: "column", gap: 1.5, maxWidth: 620 }}>
      <Typography component="h2" sx={{ fontSize: "1.25rem", fontWeight: 650 }}>
        Set a target weight first
      </Typography>
      <Typography sx={{ color: "var(--text2)" }}>
        The plan shares your money out by the weight you want each holding or watchlist ticker to have. Nothing has a
        target yet.
      </Typography>
      <Box
        component="ol"
        sx={{ m: 0, p: 0, listStyle: "none", counterReset: "step", display: "flex", flexDirection: "column", gap: 1, color: "var(--text2)" }}
      >
        {STEPS.map((step) => (
          <Box component="li" key={step} sx={stepBadge}>
            {step}
          </Box>
        ))}
      </Box>
      <Box>
        <Button component={Link} href="/portfolio" variant="contained" size="small">
          Go to Portfolio
        </Button>
      </Box>
    </Panel>
  );
}

/** "This month": the form and the preview, which lives only in this component's state until saved. */
function ThisMonth({ initialAmount, active }: { initialAmount: number | null; active: boolean }) {
  const { save, load } = usePlans();
  const [amount, setAmount] = useState(initialAmount !== null ? initialAmount.toFixed(2) : "");
  const [wholeShares, setWholeShares] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [refreshed, setRefreshed] = useState(false);
  const make = useAction();
  const saving = useAction();

  // Once a plan is on screen the switch shows that plan's mode; a flip only sticks when the new plan arrives.
  function request(whole: boolean) {
    const value = parseAmount(amount);
    if (value === null) {
      make.setError(AMOUNT_ERROR);
      return;
    }
    void make.run(async () => {
      const next = await previewPlan({ amount: value, whole_shares: whole });
      setPlan(next);
      setRefreshed(false);
      setWholeShares(next.whole_shares);
    });
  }

  // The saved plan again, e.g. after an ISIN was added, so its tickets carry it. A late answer for a
  // plan no longer shown (a new preview, another save) is dropped.
  // A .then, not await: the effect below calls it, and the lint reads code after an await as synchronous.
  function reload(): Promise<void> {
    if (plan?.id == null) return Promise.resolve();
    return load(plan.id).then((fresh) => setPlan((current) => (current?.id === fresh.id ? fresh : current)));
  }

  // This panel stays mounted while hidden, and a line may have been placed on the Orders view since:
  // back on this view, the saved plan again (a no-op while none is shown).
  useWhenActive(active, () => void reload().catch(() => {}));

  function toggleWhole(next: boolean) {
    if (plan) request(next);
    else setWholeShares(next);
  }

  // The field changed since this plan was made: saving would store a plan for another amount.
  const stale = plan !== null && plan.id === null && parseAmount(amount) !== plan.amount_eur;

  const footer =
    plan?.created_at ? (
      <Typography sx={{ fontSize: "0.8125rem", color: "var(--text2)", display: "flex", gap: 1, alignItems: "center" }} role="status">
        <Box component="span" aria-hidden sx={{ display: "flex", color: "var(--accent)" }}>
          <Check size={16} />
        </Box>
        Saved {planSavedAt(plan.created_at)}. You find it under Saved plans.
      </Typography>
    ) : plan ? (
      <Button
        variant="contained"
        disabled={stale || saving.submitting || make.submitting}
        onClick={() =>
          void saving.run(async () => {
            const stored = await save({ amount: plan.amount_eur, whole_shares: plan.whole_shares });
            setRefreshed(plansDiffer(plan, stored));
            setPlan(stored);
          })
        }
      >
        Save plan
      </Button>
    ) : null;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
      <PlanForm
        amount={amount}
        onAmountChange={setAmount}
        wholeShares={wholeShares}
        onWholeSharesChange={toggleWhole}
        onSubmit={() => request(wholeShares)}
        pending={make.submitting || saving.submitting}
      />
      {make.error && <Alert severity="error">{make.error}</Alert>}
      {saving.error && <Alert severity="error">{saving.error}</Alert>}
      {stale && (
        <Typography role="status" sx={{ fontSize: "0.8125rem", color: "var(--warn)" }}>
          This plan is for {formatAmount(plan.amount_eur)} EUR. Press Make plan to update.
        </Typography>
      )}
      {refreshed && plan?.created_at && (
        <Alert severity="info">Prices were refreshed when saving; this is the plan that was saved.</Alert>
      )}
      {plan && plan.id !== null && <OrdersSection key={plan.id} plan={plan} footer={footer} onChanged={reload} onPlaced={() => void reload().catch(() => {})} />}
      {plan && plan.id === null && <PlanResult plan={plan} footer={plan.lines.length > 0 ? footer : null} />}
    </Box>
  );
}

export default function PlanPage() {
  const { data: prefs, error: prefsError } = useSWR<Preferences>("/preferences", apiFetch);
  const { data: summary, error: summaryError, mutate: retrySummary } = useSWR<PortfolioSummary>("/portfolio/summary", apiFetch);
  // This month and Saved plans are one route; only ?tab changes, which Next does not remount.
  // useSearchParams needs no Suspense boundary here because the (shell) routes are dynamic (the layout
  // reads the session); if this page were ever prerendered statically, wrap it in <Suspense>.
  const tab = useSearchParams().get("tab");
  const view: "month" | "saved" | "orders" = tab === "saved" || tab === "orders" ? tab : "month";

  // Preferences only prefill the amount: if they fail, the field starts empty.
  const ready = summary !== undefined && (prefs !== undefined || prefsError);

  return (
    <Box>
      <PageHeader title="Portfolio" />
      <PortfolioTabs current={view} />

      {/* Both panels stay mounted, so a preview survives a look at the saved plans. */}
      <Box hidden={view !== "month"}>
        {/* A failed background revalidation keeps the data on screen; only a first load failure shows. */}
        {summaryError && !summary && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => void retrySummary()}>
                Retry
              </Button>
            }
          >
            Could not load your portfolio.
          </Alert>
        )}
        {!summaryError && !ready && <PlanSkeleton />}
        {ready && !hasTargets(summary) && <NoTargets />}
        {ready && hasTargets(summary) && <ThisMonth initialAmount={prefs?.monthly_contribution ?? null} active={view === "month"} />}
      </Box>
      <Box hidden={view !== "saved"}>
        <PlanHistory active={view === "saved"} />
      </Box>
      {view === "orders" && <OrdersView />}

      <Typography
        sx={{ mt: 2, fontSize: "0.75rem", color: "var(--muted)", display: "flex", gap: 1, alignItems: "center" }}
      >
        <Box component="span" sx={{ color: "var(--accent)", display: "flex" }}>
          <ShieldCheck size={15} aria-hidden />
        </Box>
        {DISCLAIMER}
      </Typography>
    </Box>
  );
}
