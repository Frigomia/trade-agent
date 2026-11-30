import type { ReactNode } from "react";
import { Box } from "@mui/material";
import { WIDE } from "@/lib/wide";

/* A wide column and a side column from 1180px; one column below it (docs/design/settings-cards).
   The pages and their skeletons share these, so both have the same shape. */

const SIDE_WIDTH = "380px";
const STACK = { display: "grid", gridTemplateColumns: "minmax(0,1fr)", alignContent: "start", gap: 2, minWidth: 0 } as const;

/**
 * Account. The markup is in the order a phone reads it (who, then the main cards, then the rest);
 * when wide, `profile` and `rest` make up the side column beside `main`.
 */
export function AccountColumns({ profile, main, rest }: { profile: ReactNode; main: ReactNode; rest: ReactNode }) {
  return (
    <Box
      sx={{
        ...STACK,
        [WIDE]: {
          gridTemplateColumns: `minmax(0,1fr) ${SIDE_WIDTH}`,
          // The second row takes the slack, so the profile card keeps its own height.
          gridTemplateRows: "auto 1fr",
          gridTemplateAreas: '"main profile" "main rest"',
          alignItems: "start",
        },
      }}
    >
      <Box sx={{ ...STACK, [WIDE]: { gridArea: "profile" } }}>{profile}</Box>
      <Box sx={{ ...STACK, [WIDE]: { gridArea: "main" } }}>{main}</Box>
      <Box sx={{ ...STACK, [WIDE]: { gridArea: "rest" } }}>{rest}</Box>
    </Box>
  );
}

/**
 * A form and the settings beside it. Below 1180px both columns dissolve into one, so a save bar at
 * the end of `side` can stick to the bottom of the whole form.
 */
export function FormWithSide({ form, side }: { form: ReactNode; side: ReactNode }) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        [WIDE]: { display: "grid", gridTemplateColumns: `minmax(0,1fr) ${SIDE_WIDTH}`, alignItems: "start" },
      }}
    >
      <Box sx={{ display: "contents", [WIDE]: STACK }}>{form}</Box>
      {/* The side padding, taken back by the margin, keeps the cards' shadows from being clipped. */}
      <Box sx={{ display: "contents", [WIDE]: { ...STACK, position: "sticky", top: 24, maxHeight: "calc(100vh - 48px)", overflowY: "auto", marginLeft: "-16px", marginRight: "-16px", paddingLeft: "16px", paddingRight: "16px", paddingBottom: "24px" } }}>
        {side}
      </Box>
    </Box>
  );
}
