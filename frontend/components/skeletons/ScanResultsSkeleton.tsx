import { Box } from "@mui/material";
import { Bone, Loading } from "@/components/ui/Placeholder";
import { Lines, Row, SkeletonPanel } from "./parts";

/** Scan results in the order of ScanResults: counts, explanation, filter, list, coverage notes. */
export function ScanResultsSkeleton() {
  return (
    <Loading shape="scan-results" sx={{ display: "grid", gap: 2, maxWidth: 900, minWidth: 0 }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: "6px 22px", px: 0.5 }}>
        {[0, 1, 2, 3, 4, 5].map((count) => (
          <Bone key={count} w="7rem" h="1.5rem" />
        ))}
      </Box>
      <Box sx={{ px: 0.5 }}>
        <Lines widths={["100%", "96%", "70%"]} />
        {/* The same paragraph runs to about seven lines on a phone. */}
        <Box sx={{ display: { md: "none" }, mt: 1 }}>
          <Lines widths={["94%", "98%", "88%", "50%"]} />
        </Box>
      </Box>
      <Bone h={{ xs: "3.25rem", md: "2.75rem" }} />
      <SkeletonPanel sx={{ p: "4px 20px", gap: 0 }}>
        {[0, 1, 2, 3].map((row) => (
          <Row key={row} sx={{ py: 2, borderBottom: row < 3 ? "1px solid var(--line)" : 0 }}>
            <Bone w="2.5rem" h="2.5rem" />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Lines widths={["40%", "70%"]} />
            </Box>
            <Bone w="5rem" h="1.25rem" />
          </Row>
        ))}
      </SkeletonPanel>
      <SkeletonPanel sx={{ p: "16px 20px" }}>
        <Bone w="9rem" h="1.125rem" />
        <Lines widths={["85%", "65%"]} />
      </SkeletonPanel>
    </Loading>
  );
}
