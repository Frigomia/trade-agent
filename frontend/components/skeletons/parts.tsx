import type { ReactNode } from "react";
import { Box, type SxProps, type Theme } from "@mui/material";
import { Panel } from "@/components/ui/Panel";
import { Bone, type Size } from "@/components/ui/Placeholder";

/** A real panel holding grey shapes, so a skeleton reads as the same material as the page. */
export function SkeletonPanel({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  return <Panel sx={[{ p: "20px", display: "grid", gap: 1.5, alignContent: "start", minWidth: 0 }, ...(Array.isArray(sx) ? sx : [sx])]}>{children}</Panel>;
}

/** Lines of text of the given widths. */
export function Lines({ widths, h = "0.75rem" }: { widths: string[]; h?: Size }) {
  return (
    <Box sx={{ display: "grid", gap: 1 }}>
      {widths.map((w, i) => (
        // A fixed list that never reorders, so the position is its identity.
        <Bone key={i} w={w} h={h} />
      ))}
    </Box>
  );
}

/** Items side by side, vertically centred. */
export function Row({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  return <Box sx={[{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }, ...(Array.isArray(sx) ? sx : [sx])]}>{children}</Box>;
}
