"use client";

import { useEffect, useRef } from "react";
import useSWR from "swr";
import { Check, Minus, X, type LucideIcon } from "lucide-react";
import { Alert, Box, Table, TableBody, TableCell, TableHead, TableRow, Typography, useMediaQuery } from "@mui/material";
import { apiFetch } from "@/lib/api/client";
import type { RecommendationOut } from "@/lib/api/recommendation-types";
import { formatPct } from "@/lib/format";
import { buildTrackRecord, type Kind, type TrackRow, type Verdict } from "@/lib/trackRecord";
import { WIDE, WIDE_QUERY } from "@/lib/wide";
import { PageHeader } from "@/components/shell/PageHeader";
import { ActionChip } from "@/components/recommendations/RecommendationCard";
import { Bar } from "@/components/ui/Bar";
import { Panel } from "@/components/ui/Panel";
import { TrackRecordSkeleton } from "@/components/skeletons/TrackRecordSkeleton";
import { TrackRecordEmpty } from "@/components/recommendations/TrackRecordEmpty";

const VERDICT_WORD: Record<Verdict, string> = {
  matched: "Matched",
  missed: "Missed",
  unscored: "Not scored",
};

// The verdict is an icon and a word, never a colour: the move beside it is green or red because it is a price move.
const VERDICT_ICON: Record<Verdict, LucideIcon> = { matched: Check, missed: X, unscored: Minus };

function VerdictMark({ verdict }: { verdict: Verdict }) {
  const Icon = VERDICT_ICON[verdict];
  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.625, fontSize: "0.75rem", color: "var(--text2)" }}>
      <Icon size={13} aria-hidden />
      {VERDICT_WORD[verdict]}
    </Box>
  );
}

const DECISION_WORD: Record<string, string> = {
  APPROVED: "Approved",
  REJECTED: "Dismissed",
  PENDING: "Pending",
  SUPERSEDED: "Replaced or withdrawn",
};

const KIND_WORD: Record<Kind, string> = { holdings: "Holdings call", discovery: "Discovery idea" };
const KIND_GROUP: Record<Kind, string> = { holdings: "Holdings calls", discovery: "Discovery ideas" };
const KINDS: Kind[] = ["holdings", "discovery"];

/** The person's own note on a dismissal, and the day the move was measured from when it is not the call's. */
function RowNotes({ row: { rec, entryDay, movePct } }: { row: TrackRow }) {
  return (
    <>
      {rec.status === "REJECTED" && rec.dismissal_reason && (
        <Typography sx={{ color: "var(--text2)", fontSize: "0.8125rem", overflowWrap: "anywhere" }}>
          Your note: {rec.dismissal_reason}
        </Typography>
      )}
      {movePct !== null && entryDay !== rec.created_at.slice(0, 10) && (
        <Typography sx={{ color: "var(--muted)", fontSize: "0.75rem" }}>
          Measured from the first close on or after {entryDay}
        </Typography>
      )}
    </>
  );
}

/** The price move: signed, and green or red because it is a price move. */
function Move({ pct }: { pct: number | null }) {
  return (
    <Typography
      component="span"
      sx={{ display: "block", fontWeight: 650, fontSize: "inherit", fontVariantNumeric: "tabular-nums", color: pct === null ? "var(--muted)" : pct < 0 ? "var(--down)" : "var(--up)" }}
    >
      {pct === null ? "—" : formatPct(pct)}
    </Typography>
  );
}

const COLUMNS = ["Company", "Call", "Day", "Source", "Your decision", "20 days later", "Outcome"];

function CallsTable({ rows }: { rows: TrackRow[] }) {
  return (
    <Table aria-label="Calls" sx={{ "& th, & td": { fontSize: "0.8125rem", padding: "12px 8px", whiteSpace: "nowrap" }, "& th": { fontWeight: 500 }, "& tbody tr:last-of-type td": { borderBottom: 0 } }}>
      <TableHead>
        <TableRow>
          {COLUMNS.map((column) => (
            <TableCell key={column} align={column === "20 days later" ? "right" : "left"}>{column}</TableCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.rec.id}>
            {/* The one cell whose text may wrap: a note can be long. */}
            <TableCell sx={{ "&&": { whiteSpace: "normal" } }}>
              <Typography sx={{ fontWeight: 650, fontSize: "0.9375rem" }}>{row.rec.ticker}</Typography>
              <RowNotes row={row} />
            </TableCell>
            <TableCell><ActionChip action={row.rec.action} /></TableCell>
            <TableCell sx={{ fontVariantNumeric: "tabular-nums" }}>{row.rec.created_at.slice(0, 10)}</TableCell>
            <TableCell>{KIND_WORD[row.kind]}</TableCell>
            <TableCell>{DECISION_WORD[row.rec.status] ?? row.rec.status}</TableCell>
            <TableCell align="right"><Move pct={row.movePct} /></TableCell>
            <TableCell><VerdictMark verdict={row.verdict} /></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function TrackRecordPage() {
  const { data, error, mutate } = useSWR<RecommendationOut[]>("/analysis/recommendations", apiFetch);
  const asked = useRef(false);

  // Nothing computes outcomes on a schedule, so opening this page asks the backend to evaluate
  // whatever is due (28 days old, batch of 50). Best effort: a failure just leaves older data.
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    apiFetch("/memory/evaluate-outcomes", { method: "POST" })
      .then(() => mutate())
      .catch(() => {});
  }, [mutate]);

  const summary = data ? buildTrackRecord(data) : null;
  const isWide = useMediaQuery(WIDE_QUERY);
  const kinds = summary ? KINDS.filter((kind) => summary.bySource[kind].count > 0) : [];

  return (
    <Box>
      <PageHeader title="Track record" subtitle="How past calls looked 20 trading days later" />

      {error && <Alert severity="error">Could not load your track record.</Alert>}

      {!data && !error && <TrackRecordSkeleton />}

      {summary && summary.rows.length === 0 && <TrackRecordEmpty />}

      {summary && summary.rows.length > 0 && (
        <Panel sx={{ p: "20px 24px", mb: 2 }}>
          {/* The scores side by side; on a wide screen the note on measuring takes the last column. */}
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(auto-fit, minmax(220px, 1fr))" }, columnGap: 4, rowGap: 2.5, [WIDE]: { gridTemplateColumns: `repeat(${kinds.length}, minmax(0, 1fr)) minmax(0, 1.2fr)` } }}>
            {kinds.map((kind) => {
              const { count, matched, scored } = summary.bySource[kind];
              return (
                <Box component="section" key={kind} aria-label={KIND_GROUP[kind]}>
                  <Typography sx={{ fontSize: "0.8125rem", fontWeight: 650, color: "var(--text2)" }}>
                    {KIND_GROUP[kind]}
                  </Typography>
                  <Typography sx={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                    {count} {count === 1 ? "call" : "calls"}, {scored} scored
                  </Typography>
                  {scored === 0 ? (
                    <Typography sx={{ fontSize: "0.9375rem", mt: 0.75, color: "var(--muted)" }}>None scored yet</Typography>
                  ) : (
                    <>
                      <Typography sx={{ fontSize: "2.5rem", fontWeight: 650, letterSpacing: "-0.035em", lineHeight: 1.1 }}>
                        {matched}{" "}
                        <Box component="span" sx={{ color: "var(--muted)", fontSize: "1.75rem" }}>
                          of {scored}
                        </Box>
                      </Typography>
                      <Typography sx={{ fontSize: "0.9375rem", mt: 0.5 }}>calls moved the way the action implied</Typography>
                      <Bar value={(matched / scored) * 100} label={`${KIND_GROUP[kind]} matched`} valueText={`${matched} of ${scored}`} sx={{ mt: 1.5 }} />
                    </>
                  )}
                </Box>
              );
            })}
          <Typography sx={{ color: "var(--muted)", fontSize: "0.75rem", lineHeight: 1.55, maxWidth: "72ch", gridColumn: "1 / -1", [WIDE]: { gridColumn: "auto" } }}>
            {summary.scored > 0 &&
              "Each percentage below is the stock's own price change over 20 trading days from the call's day, or, when a row says " +
                "\"Measured from\", from that earlier close (a discovery idea uses the close its saved snapshot was taken at): no " +
                "benchmark, no dividends. "}
            HOLD and WATCH aren&apos;t scored, and a company that a later scan found again counts again. A small sample,
            not a forecast.
          </Typography>
          </Box>
        </Panel>
      )}

      {summary && summary.rows.length > 0 && isWide && (
        <Panel sx={{ p: "4px 20px" }}>
          <CallsTable rows={summary.rows} />
        </Panel>
      )}

      {summary && summary.rows.length > 0 && !isWide && (
        <Panel sx={{ p: "2px 20px" }}>
        <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0 }}>
          {summary.rows.map((row) => {
            const { rec, kind, verdict, movePct } = row;
            return (
              <Box
                component="li"
                key={rec.id}
                sx={{
                  display: "flex",
                  gap: 1.25,
                  alignItems: "center",
                  py: 1.75,
                  borderBottom: "1px solid var(--line)",
                  "&:last-of-type": { borderBottom: 0 },
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Typography sx={{ fontWeight: 650, fontSize: "0.9375rem" }}>{rec.ticker}</Typography>
                    <ActionChip action={rec.action} />
                  </Box>
                  <Typography sx={{ color: "var(--muted)", fontSize: "0.75rem", mt: 0.25 }}>
                    {rec.created_at.slice(0, 10)} · {KIND_WORD[kind]} · {DECISION_WORD[rec.status] ?? rec.status}
                  </Typography>
                  <RowNotes row={row} />
                </Box>
                <Box sx={{ textAlign: "right" }}>
                  <Move pct={movePct} />
                  <VerdictMark verdict={verdict} />
                </Box>
              </Box>
            );
          })}
        </Box>
        </Panel>
      )}
    </Box>
  );
}
