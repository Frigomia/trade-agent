import type { ComponentProps, ReactNode } from "react";
import { Box, Typography, type SxProps, type Theme } from "@mui/material";
import { Panel } from "@/components/ui/Panel";

/** From here a row has room for its name beside its controls (docs/design/settings-layout). */
export const SIDE_BY_SIDE = "@media (min-width: 1180px)";

const ONE_COLUMN = "minmax(0,1fr)"; // the column may shrink below its widest content

/** One panel holding a settings page's rows. */
export function Sheet({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Panel
      sx={[
        { px: { xs: 2, md: 3.5 }, py: 0.5, display: "grid", gridTemplateColumns: ONE_COLUMN, minWidth: 0 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Panel>
  );
}

/** A named part of a settings sheet: what it is on the left, its controls on the right. */
export function SheetRow({
  title,
  hint,
  titleProps,
  children,
  sx,
  ...rest
}: {
  title?: ReactNode;
  hint?: ReactNode;
  /** Extra attributes for the heading, for a row that moves focus to it. */
  titleProps?: Record<string, string | number | undefined>;
} & Omit<ComponentProps<typeof Box>, "title">) {
  return (
    <Box
      {...rest}
      component="section"
      data-sheet-row=""
      sx={[
        {
          display: "grid",
          gridTemplateColumns: ONE_COLUMN,
          columnGap: 4,
          rowGap: 1.75,
          py: 2.75,
          minWidth: 0,
          borderTop: "1px solid var(--line)",
          "&:first-of-type": { borderTop: 0 },
          [SIDE_BY_SIDE]: { gridTemplateColumns: "320px minmax(0,1fr)" },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {title && (
        <Box sx={{ minWidth: 0 }}>
          {/* A placeholder (a skeleton's grey line) is not a heading or a paragraph: it gets a plain block. */}
          <Typography {...titleProps} component={typeof title === "string" ? "h2" : "div"} sx={{ fontSize: "0.9375rem", fontWeight: 650, outline: "none" }}>
            {title}
          </Typography>
          {hint && (
            <Typography component={typeof hint === "string" ? "p" : "div"} sx={{ fontSize: "0.75rem", color: "var(--muted)", lineHeight: 1.5, mt: 0.5, maxWidth: "34ch" }}>{hint}</Typography>
          )}
        </Box>
      )}
      <Box sx={{ display: "grid", gridTemplateColumns: ONE_COLUMN, gap: 1.75, alignContent: "start", minWidth: 0 }}>{children}</Box>
    </Box>
  );
}
