import { Box } from "@mui/material";
import { Bone, Loading } from "@/components/ui/Placeholder";
import { Lines, Row, SkeletonPanel } from "./parts";

const ROWS = [0, 1, 2, 3, 4];

/** Track record under its header: the summary of both groups, then the list of calls. */
export function TrackRecordSkeleton() {
  return (
    <Loading shape="track-record">
      <SkeletonPanel sx={{ p: "20px 24px", mb: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2.5 }}>
        {[0, 1].map((group) => (
          <Box key={group} sx={{ display: "grid", gap: 1.25, alignContent: "start" }}>
            <Bone w="7rem" />
            <Bone w="9rem" />
            <Bone w="6rem" h="2.5rem" />
            <Bone w="80%" h="0.875rem" />
            <Bone h="0.5rem" />
          </Box>
        ))}
      </SkeletonPanel>
      <SkeletonPanel sx={{ p: "2px 20px", gap: 0 }}>
        {ROWS.map((row) => (
          <Row key={row} sx={{ py: 2.25, borderBottom: row < ROWS.length - 1 ? "1px solid var(--line)" : 0 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Lines widths={["5rem", "70%"]} />
            </Box>
            <Box sx={{ display: "grid", gap: 1, justifyItems: "end" }}>
              <Bone w="3.5rem" />
              <Bone w="4.5rem" />
            </Box>
          </Row>
        ))}
      </SkeletonPanel>
    </Loading>
  );
}
