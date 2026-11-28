import { Box, type SxProps, type Theme } from "@mui/material";

/** A block's height in rem, or one per layout. */
export type BlockHeight = string | { xs: string; md: string };

const visuallyHidden = { position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" } as const;

/**
 * Track blocks that hold the place of content still being read, so the page does not move when it
 * arrives (DESIGN.md: loading skeletons with the same shape as the content).
 */
export function Placeholder({ heights, sx }: { heights: BlockHeight[]; sx?: SxProps<Theme> }) {
  return (
    <Box role="status" aria-label="Loading" sx={[{ display: "grid", gap: 2 }, ...(Array.isArray(sx) ? sx : [sx])]}>
      <Box component="span" sx={visuallyHidden}>
        Loading…
      </Box>
      {heights.map((height, i) => (
        // A fixed list that never reorders, so the position is its identity.
        <Box key={i} aria-hidden="true" sx={{ height, borderRadius: "22px", bgcolor: "var(--track)" }} />
      ))}
    </Box>
  );
}
