import { Bone, Loading } from "@/components/ui/Placeholder";
import { Lines, Row, SkeletonPanel } from "./parts";

/** This month's plan: the form row of PlanForm, then the result below it. */
export function PlanSkeleton() {
  return (
    <Loading shape="plan" sx={{ display: "grid", gap: 1.75 }}>
      <SkeletonPanel sx={{ p: { xs: "16px", md: "16px 20px" }, display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center" }}>
        <Bone w={{ xs: "100%", md: "12rem" }} h="3.5rem" r="14px" />
        <Bone w="11rem" h="1.5rem" />
        <Bone w={{ xs: "100%", md: "7rem" }} h="2.75rem" />
        <Bone w="12rem" sx={{ ml: { md: "auto" } }} />
      </SkeletonPanel>
      <SkeletonPanel>
        <Bone w="10rem" h="1.125rem" />
        {[0, 1, 2].map((line) => (
          <Row key={line} sx={{ justifyContent: "space-between" }}>
            <Lines widths={["9rem", "13rem"]} />
            <Bone w="5rem" h="1.25rem" />
          </Row>
        ))}
      </SkeletonPanel>
    </Loading>
  );
}
