import { Box, Typography } from "@mui/material";
import { Panel } from "@/components/ui/Panel";
import { Bone } from "@/components/ui/Placeholder";

/** This month's totals across everyone; grey shapes, never zeros, until the users are read. */
export function MonthSummary({ totals }: { totals: { runs: number; chat: number; near: number } | null }) {
  const rows = [
    ["Analysis runs", totals?.runs],
    ["Chat messages", totals?.chat],
    ["People near or at a limit", totals?.near],
  ] as const;
  return (
    <Panel component="section" aria-labelledby="month-summary" sx={{ p: "18px 20px", display: "grid", gap: 1.25 }}>
      <Typography id="month-summary" component="h2" sx={{ fontSize: "0.9375rem", fontWeight: 650, letterSpacing: "-0.01em" }}>
        This month
      </Typography>
      <Box component="dl" sx={{ m: 0, display: "grid", gap: 1.25 }}>
        {rows.map(([label, value]) => (
          <Box key={label} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, borderTop: "1px solid var(--line)", pt: 1.25, fontSize: "0.8125rem" }}>
            <Box component="dt" sx={{ color: "var(--text2)" }}>{label}</Box>
            <Box component="dd" sx={{ m: 0, fontWeight: 650, fontVariantNumeric: "tabular-nums" }}>
              {value === undefined ? <Bone w="2rem" /> : value}
            </Box>
          </Box>
        ))}
      </Box>
    </Panel>
  );
}
