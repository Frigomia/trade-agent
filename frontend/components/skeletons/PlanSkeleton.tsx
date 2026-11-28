import { Bone, Loading } from "@/components/ui/Placeholder";
import { SkeletonPanel } from "./parts";

/** This month's plan: the form of PlanForm. A result appears only after Make plan, so none is drawn. */
export function PlanSkeleton() {
  return (
    <Loading shape="plan">
      <SkeletonPanel sx={{ p: { xs: "16px", md: "16px 20px" }, display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center" }}>
        <Bone w={{ xs: "100%", md: "12rem" }} h="4.5rem" r="14px" />
        <Bone w="11rem" h="1.5rem" />
        <Bone w={{ xs: "100%", md: "7rem" }} h="2.75rem" />
        <Bone w="12rem" sx={{ ml: { md: "auto" } }} />
        <Bone w="70%" h="1.5rem" sx={{ display: { md: "none" } }} />
      </SkeletonPanel>
    </Loading>
  );
}
