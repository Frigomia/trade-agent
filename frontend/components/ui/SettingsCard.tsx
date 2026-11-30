import type { ComponentProps, ElementType, ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import { Panel } from "@/components/ui/Panel";

/** One section of a settings page as a card: its name, with its state to the right, above its controls. */
export function SettingsCard({
  title,
  hint,
  aside,
  titleProps,
  children,
  sx,
  component = "section",
  ...rest
}: {
  title?: ReactNode;
  hint?: ReactNode;
  /** Shown at the right of the name: a state chip or a date. */
  aside?: ReactNode;
  /** Extra attributes for the heading, for a card that moves focus to it. */
  titleProps?: Record<string, string | number | undefined>;
  component?: ElementType;
} & Omit<ComponentProps<typeof Box>, "title">) {
  return (
    <Panel
      {...rest}
      component={component}
      data-settings-card=""
      sx={[
        // The column may shrink below its widest content.
        { display: "grid", gridTemplateColumns: "minmax(0,1fr)", alignContent: "start", gap: 1.75, p: { xs: 2, md: "20px 24px" }, minWidth: 0 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {title && (
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5, flexWrap: "wrap" }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {/* A placeholder (a skeleton's grey line) is not a heading or a paragraph: it gets a plain block. */}
            <Typography {...titleProps} component={typeof title === "string" ? "h2" : "div"} sx={{ fontSize: "0.9375rem", fontWeight: 650, outline: "none" }}>
              {title}
            </Typography>
            {hint && (
              <Typography component={typeof hint === "string" ? "p" : "div"} sx={{ fontSize: "0.75rem", color: "var(--muted)", lineHeight: 1.5, mt: 0.25 }}>
                {hint}
              </Typography>
            )}
          </Box>
          {aside}
        </Box>
      )}
      {children}
    </Panel>
  );
}
