import Link from "next/link";
import { Box, Button, Typography } from "@mui/material";
import { Ban, Check, CircleCheck, CircleDashed, CircleX, Eye, Pencil, Sparkles, Trash2 } from "lucide-react";
import { Change } from "@/components/ui/Change";
import { Logo } from "@/components/ui/Logo";
import { ResearchAction } from "./ResearchAction";
import { Panel } from "@/components/ui/Panel";
import type { DiscoverItem } from "@/lib/api/discover-types";
import type { CardMotion } from "@/lib/useDiscoverList";
import { addedText, decisionChip, isAnalyzed, metaText, nameOf, priceText, targetsText, viewLabel, type DecisionChip } from "@/lib/discoverList";

const muted = { fontSize: "0.75rem", color: "var(--muted)" } as const;

const DECISIONS = {
  approved: { Icon: CircleCheck, word: "Approved", accent: true },
  dismissed: { Icon: CircleX, word: "Dismissed", accent: false },
  withdrawn: { Icon: Ban, word: "Withdrawn", accent: false },
} as const;

/**
 * Status as shape plus word, never colour alone: a check for researched, a dashed circle for not.
 * A decision (approved, dismissed, withdrawn) replaces the analyzed pill with its own shape and word.
 */
export function StatusPill({ analyzed, running = false, decision = null }: { analyzed: boolean; running?: boolean; decision?: DecisionChip | null }) {
  if (decision) {
    const { Icon, word, accent } = DECISIONS[decision];
    return (
      <Box
        component="span"
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: 0.5,
          px: 1.25,
          minHeight: 26,
          borderRadius: 999,
          fontSize: "0.75rem",
          fontWeight: 500,
          whiteSpace: "nowrap",
          color: accent ? "var(--accent)" : "var(--text2)",
          bgcolor: accent ? "var(--accent-wash)" : "transparent",
          border: accent ? "1px solid transparent" : "1px solid var(--line2)",
        }}
      >
        <Icon size={13} aria-hidden />
        {word}
      </Box>
    );
  }
  const Icon = analyzed ? Check : CircleDashed;
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.5,
        px: 1.25,
        minHeight: 26,
        borderRadius: 999,
        fontSize: "0.75rem",
        fontWeight: 500,
        whiteSpace: "nowrap",
        color: analyzed ? "var(--accent)" : "var(--text2)",
        bgcolor: analyzed ? "var(--accent-wash)" : "transparent",
        border: running ? "1px dotted var(--line2)" : analyzed ? "1px solid transparent" : "1px dashed var(--line2)",
      }}
    >
      <Icon size={13} aria-hidden />
      {running ? "Analyzing" : analyzed ? "AI analyzed" : "Not analyzed"}
    </Box>
  );
}

function PriceBlock({ item }: { item: DiscoverItem }) {
  const price = priceText(item);
  if (price === null) {
    return (
      <Box sx={{ display: "grid", gap: 0.25, gridColumn: { xs: "1 / -1", md: "auto" }, textAlign: { md: "right" } }}>
        <Typography component="b" sx={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--text2)" }}>
          Price unavailable
        </Typography>
        <Typography component="small" sx={muted}>
          We could not get a quote. Try again later.
        </Typography>
      </Box>
    );
  }
  return (
    <Box
      sx={{
        display: "grid",
        // A phone reads it as one line: price, change, and the quote date at the right.
        gridColumn: { xs: "1 / -1", md: "auto" },
        gridTemplateColumns: { xs: "auto auto minmax(0, 1fr)", md: "minmax(0, 1fr)" },
        alignItems: "baseline",
        columnGap: 1.25,
        rowGap: 0.25,
        textAlign: { md: "right" },
        fontSize: "0.8125rem",
      }}
    >
      <Typography component="b" sx={{ fontWeight: 650, fontSize: "0.9375rem", fontVariantNumeric: "tabular-nums" }}>
        {price}
      </Typography>
      {item.change_pct !== null && (
        <Box sx={{ display: "flex", justifyContent: { md: "flex-end" } }}>
          <Change pct={item.change_pct} />
        </Box>
      )}
      <Typography component="small" sx={{ ...muted, justifySelf: { xs: "end", md: "auto" }, gridColumn: { xs: 3, md: "auto" }, textAlign: "right", color: item.stale ? "var(--warn)" : "var(--muted)" }}>
        {item.price_as_of ? `${item.stale ? "Stale quote · " : "As of "}${item.price_as_of}` : item.stale ? "Quote date unavailable" : ""}
      </Typography>
    </Box>
  );
}

/**
 * One company in the Discover list: who it is, whether a scan researched it (with the one-line
 * reading when it did, shown as text), its price and daily change, and what can be done: open the
 * report when there is one, edit its target and price range, or remove it from the list (which only
 * leaves the list).
 */
export function DiscoverCard({ item, now, onRemove, onEdit, motion }: { item: DiscoverItem; now: number; onRemove: () => void; onEdit: () => void; motion?: CardMotion }) {
  const name = nameOf(item);
  const targets = targetsText(item);
  const analyzed = isAnalyzed(item);
  const chip = decisionChip(item);
  const label = viewLabel(chip);
  // The first action opens a saved result or explicitly starts company research.
  const hasReport = analyzed && item.report_id !== null;
  const overview = `/discover/company/${encodeURIComponent(item.ticker)}`;
  const report = `/today/${item.report_id}?view=idea`;
  return (
    // The row opens and closes (globals.css). The space between cards is inside it, so it closes too.
    <Box component="li" data-card-row="" data-motion={motion} inert={motion === "leaving"} sx={{ listStyle: "none", "&:last-of-type > div > div": { pb: 0 } }}>
      <div>
        <Box sx={{ pb: 1.5 }}>
          <Panel
            data-card=""
            sx={{
              p: { xs: "16px", md: "16px 20px" },
              display: "grid",
              // A phone stacks three rows: who it is, the price on one line, the actions. From md they sit side by side.
              gridTemplateColumns: { xs: "auto minmax(0, 1fr)", md: "auto minmax(0, 1fr) 150px auto" },
              columnGap: { xs: "14px", md: 2 },
              rowGap: { xs: 1.5, md: 0 },
              alignItems: { xs: "start", md: "center" },
            }}
          >
            <Box sx={{ alignSelf: "start" }}>
              <Logo ticker={item.ticker} name={name} size={48} />
            </Box>
            <Box sx={{ minWidth: 0, display: "grid", gap: 0.5 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                {hasReport ? (
                  <Box component={Link} href={report} aria-label={`Open the investment report for ${name}`} sx={{ fontWeight: 650, fontSize: "1rem", color: "var(--text)", textDecoration: "none", overflowWrap: "anywhere", "&:hover": { textDecoration: "underline" } }}>
                    {name}
                  </Box>
                ) : (
                  <Box component={Link} href={`/discover/company/${encodeURIComponent(item.ticker)}`} aria-label={`Open the company overview for ${name}`} sx={{ fontWeight: 650, fontSize: "1rem", color: "var(--text)", textDecoration: "none", overflowWrap: "anywhere", "&:hover": { textDecoration: "underline" } }}>
                    {name}
                  </Box>
                )}
                <StatusPill analyzed={analyzed} running={item.analysis?.status === "running"} decision={chip} />
              </Box>
              <Typography sx={muted}>{[metaText(item), addedText(item, now)].filter(Boolean).join(" · ")}</Typography>
              {analyzed && (chip === "withdrawn" || item.insight) && (
                <Box component="p" sx={{ m: 0, display: "flex", gap: 0.75, alignItems: "flex-start", fontSize: "0.8125rem", color: "var(--text2)" }}>
                  <Sparkles size={13} aria-hidden style={{ flex: "none", marginTop: 3 }} />
                  <span>{chip === "withdrawn" ? "The latest scan no longer found this compelling." : item.insight}</span>
                </Box>
              )}
              {targets && <Typography sx={{ ...muted, color: "var(--text2)" }}>{targets}</Typography>}
            </Box>
            <PriceBlock item={item} />
            {/* Edit and Remove remain separate 44px actions beside research or the saved result. */}
            <Box sx={{ display: "flex", gap: 1, gridColumn: { xs: "1 / -1", md: "auto" }, justifyContent: { md: "flex-end" } }}>
              {hasReport && (
                <Button component={Link} href={report} variant="outlined" size="small" startIcon={<Eye size={15} aria-hidden />} aria-label={label === "View decision" ? `View the decision for ${name}` : `View the report for ${name}`} sx={{ flex: { xs: 1, md: "none" }, minHeight: 44 }}>
                  {label}
                </Button>
              )}
              {!hasReport && (item.analysis?.status === "no_opportunity" || item.analysis?.status === "ineligible") && <Button component={Link} href={overview} variant="outlined" sx={{ flex: 1, minHeight: 44 }}>View result</Button>}
              {!hasReport && item.analysis?.status !== "no_opportunity" && item.analysis?.status !== "ineligible" && <ResearchAction item={item} />}
              <Button
                variant="outlined"
                size="small"
                onClick={onEdit}
                aria-label={`Edit target for ${name}`}
                title="Edit target and price range"
                sx={{ minHeight: 44, minWidth: 44, px: 0, color: "var(--text2)" }}
              >
                <Pencil size={16} aria-hidden />
              </Button>
              <Button variant="outlined" size="small" onClick={onRemove} aria-label={`Remove ${name} from Discover`} title="Remove from Discover" sx={{ minHeight: 44, minWidth: 44, px: 0, color: "var(--text2)" }}>
                <Trash2 size={16} aria-hidden />
              </Button>
            </Box>
          </Panel>
        </Box>
      </div>
    </Box>
  );
}
