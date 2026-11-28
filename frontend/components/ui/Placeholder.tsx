import type { ReactNode } from "react";
import { Box, type SxProps, type Theme } from "@mui/material";

/** A length in rem or percent, or one per layout. */
export type Size = string | { xs: string; md: string };
export type BlockHeight = Size;

const visuallyHidden = { position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" } as const;

/**
 * Wraps what holds a page's place while it is read: announced once as loading, the shapes hidden from
 * screen readers. `shape` names which page it stands for, and `sx` lays the shapes out.
 */
export function Loading({ shape, sx, children }: { shape: string; sx?: SxProps<Theme>; children: ReactNode }) {
  return (
    <Box role="status" aria-label="Loading" sx={{ minWidth: 0 }}>
      <Box component="span" sx={visuallyHidden}>
        Loading…
      </Box>
      <Box aria-hidden="true" data-shape={shape} sx={sx}>
        {children}
      </Box>
    </Box>
  );
}

/** One grey shape standing for a line of text, a control or an image. */
export function Bone({ w = "100%", h = "0.75rem", r = "999px", sx }: { w?: Size; h?: Size; r?: string; sx?: SxProps<Theme> }) {
  return <Box data-bone="" sx={[{ width: w, height: h, borderRadius: r, maxWidth: "100%", flexShrink: 0, bgcolor: "var(--track)" }, ...(Array.isArray(sx) ? sx : [sx])]} />;
}

/**
 * Track blocks that hold the place of content still being read, so the page does not move when it
 * arrives (DESIGN.md: loading skeletons with the same shape as the content).
 */
export function Placeholder({ heights, sx }: { heights: BlockHeight[]; sx?: SxProps<Theme> }) {
  return (
    <Loading shape="blocks" sx={[{ display: "grid", gap: 2 }, ...(Array.isArray(sx) ? sx : [sx])]}>
      {heights.map((height, i) => (
        // A fixed list that never reorders, so the position is its identity.
        <Bone key={i} h={height} r="22px" />
      ))}
    </Loading>
  );
}
