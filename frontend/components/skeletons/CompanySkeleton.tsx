import { Box } from "@mui/material";
import { Bone, Loading } from "@/components/ui/Placeholder";
import { Lines, Row, SkeletonPanel } from "./parts";

/** The company page under its back link: logo and names, then research beside price and facts. */
export function CompanySkeleton() {
  return (
    <Loading shape="company" sx={{ display: "grid", gap: 3, minWidth: 0 }}>
      <Row sx={{ gap: 2 }}>
        <Bone w="3.5rem" h="3.5rem" />
        <Box sx={{ display: "grid", gap: 1, flex: 1, minWidth: 0 }}>
          <Bone w="14rem" h="1.75rem" />
          <Bone w="9rem" />
          <Bone w="12rem" />
        </Box>
      </Row>
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 300px" }, alignItems: "start" }}>
        <SkeletonPanel sx={{ gridColumn: { xs: 1, md: 2 }, gridRow: { xs: 1, md: "1 / 3" } }}>
          <Bone w="6rem" h="1.5rem" />
          <Bone w="70%" h="1.125rem" />
          <Lines widths={["90%", "75%"]} />
          <Bone h="2.75rem" />
          <Lines widths={["95%", "85%", "90%", "70%", "55%"]} />
          <Bone h="2.75rem" />
        </SkeletonPanel>
        <SkeletonPanel>
          <Bone w="8rem" h="1.125rem" />
          <Bone w="6rem" />
          <Bone w="11rem" h="1.875rem" />
          <Bone w="9rem" />
          <Bone h="2.75rem" w="16rem" />
          <Bone h={{ xs: "16.5rem", md: "20rem" }} r="14px" />
        </SkeletonPanel>
        <SkeletonPanel>
          <Bone w="9rem" h="1.125rem" />
          <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 2.5 }}>
            {[0, 1, 2, 3, 4].map((fact) => (
              <Box key={fact} sx={{ display: "contents" }}>
                <Bone w="60%" />
                <Bone w="80%" />
              </Box>
            ))}
          </Box>
          <Lines widths={["70%", "45%"]} />
        </SkeletonPanel>
      </Box>
    </Loading>
  );
}
