import { Box } from "@mui/material";
import { Bone, Loading } from "@/components/ui/Placeholder";
import { Row, SkeletonPanel } from "./parts";

// The table's four columns: user, analysis runs, chat messages, status. Phones stack the middle two.
const COLUMNS = { display: "grid", gap: 2, alignItems: "center", gridTemplateColumns: { xs: "minmax(0, 1fr) 4.5rem", md: "minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr) 4.5rem" } } as const;
const WIDE_ONLY = { display: { xs: "none", md: "block" } } as const;

/** The usage table while the users are read: a header row and four people. */
export function UsageSkeleton() {
  return (
    <Loading shape="usage">
      <SkeletonPanel sx={{ p: "4px 20px", gap: 0 }}>
        <Box sx={{ ...COLUMNS, py: 2, borderBottom: "1px solid var(--line)" }}>
          <Bone w="3rem" />
          <Box sx={WIDE_ONLY}>
            <Bone w="6rem" />
          </Box>
          <Box sx={WIDE_ONLY}>
            <Bone w="6rem" />
          </Box>
          <span />
        </Box>
        {[0, 1, 2, 3].map((row) => (
          <Box key={row} sx={{ ...COLUMNS, py: 2, borderBottom: row < 3 ? "1px solid var(--line)" : 0 }}>
            <Row>
              <Bone w="2rem" h="2rem" />
              <Bone w="60%" />
            </Row>
            <Box sx={WIDE_ONLY}>
              <Bone h="0.5rem" />
            </Box>
            <Box sx={WIDE_ONLY}>
              <Bone h="0.5rem" />
            </Box>
            <Bone w="4rem" h="1.25rem" />
          </Box>
        ))}
      </SkeletonPanel>
    </Loading>
  );
}
