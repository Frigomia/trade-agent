import { Box } from "@mui/material";
import { Bone, Loading } from "@/components/ui/Placeholder";
import { Lines, Row, SkeletonPanel } from "./parts";

const ROWS = [0, 1, 2];

/** A holdings report: RecommendationDetailDesktop from md, the phone column of today/[id] below it. */
export function HoldingsReportSkeleton() {
  return (
    <Loading shape="holdings-report" sx={{ width: "100%", maxWidth: { xs: 480, md: 760 }, mx: { md: "auto" } }}>
      {/* Phone: the title and price sit above the panels. */}
      <Box sx={{ display: { xs: "grid", md: "none" }, gap: 1.25 }}>
        <Row>
          <Bone w="6rem" h="1.875rem" />
          <Bone w="4rem" h="1.5rem" />
        </Row>
        <Bone w="9rem" h="1.875rem" />
        <SkeletonPanel sx={{ p: "2px 16px", gap: 0, mt: 0.75 }}>
          {ROWS.map((row) => (
            <Row key={row} sx={{ justifyContent: "space-between", py: "19px", borderBottom: row < 2 ? "1px solid var(--line)" : 0 }}>
              <Bone w="8rem" />
              <Bone w="4rem" h="1.25rem" />
            </Row>
          ))}
        </SkeletonPanel>
      </Box>
      {/* Desktop: one hero panel with the title, the price and three figures. */}
      <SkeletonPanel sx={{ display: { xs: "none", md: "grid" }, p: "24px 28px" }}>
        <Row>
          <Bone w="8rem" h="2.5rem" />
          <Bone w="4rem" h="1.5rem" />
        </Row>
        <Bone w="11rem" h="2.25rem" />
        <Box sx={{ display: "grid", gridTemplateColumns: "1.3fr 1fr 1fr", gap: 2.5, mt: 1, pt: 2, borderTop: "1px solid var(--line)" }}>
          {ROWS.map((column) => (
            <Box key={column} sx={{ display: "grid", gap: 1.5 }}>
              <Bone w="60%" />
              <Bone w="40%" h="1.75rem" />
              <Bone h="0.375rem" />
            </Box>
          ))}
        </Box>
      </SkeletonPanel>
      {/* The web second opinion reads as plain text, not as a panel. */}
      <Box sx={{ display: "grid", gap: 1.5, mt: 2, px: 0.5 }}>
        <Bone w="40%" h="1rem" />
        <Lines widths={["100%", "96%", "92%", "98%", "90%", "94%", "88%", "96%", "84%", "92%", "60%"]} />
      </Box>
      <SkeletonPanel sx={{ mt: 3, p: "14px 18px" }}>
        <Row sx={{ justifyContent: "flex-end" }}>
          <Bone w={{ xs: "50%", md: "8rem" }} h="2.75rem" sx={{ flexShrink: 1 }} />
          <Bone w={{ xs: "50%", md: "8rem" }} h="2.75rem" sx={{ flexShrink: 1 }} />
        </Row>
        <Bone w="70%" sx={{ display: { md: "none" } }} />
      </SkeletonPanel>
    </Loading>
  );
}

/** A discovery report: the Workbench's title, tab strip, tab content and decision rail. */
export function IdeaReportSkeleton() {
  return (
    <Loading shape="idea-report" sx={{ display: "grid", gap: 2, minWidth: 0 }}>
      <Row sx={{ gap: 2 }}>
        <Bone w={{ xs: "2.75rem", md: "3.5rem" }} h={{ xs: "2.75rem", md: "3.5rem" }} />
        <Box sx={{ display: "grid", gap: 1, flex: 1, minWidth: 0 }}>
          <Bone w="14rem" h="1.5rem" />
          <Bone w="9rem" />
          <Bone w="12rem" />
        </Box>
      </Row>
      {/* Phone: the decision summary comes before the tabs. */}
      <Box sx={{ display: { xs: "grid", md: "none" }, gap: 1.5 }}>
        <Lines widths={["45%", "90%", "75%"]} />
        <Bone h="4rem" r="14px" />
        <Lines widths={["80%", "65%", "70%"]} />
        <Bone h="3rem" r="14px" />
      </Box>
      <Box data-part="tabs">
        <Bone w={{ xs: "100%", md: "26rem" }} h={{ xs: "3.25rem", md: "2.75rem" }} />
      </Box>
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 300px" }, alignItems: "start" }}>
        <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
          <SkeletonPanel>
            <Bone w="35%" h="1.75rem" />
            <Lines widths={["100%", "94%", "98%", "90%", "96%", "92%", "60%"]} />
          </SkeletonPanel>
          <SkeletonPanel>
            <Bone w="30%" h="1.125rem" />
            <Lines widths={["96%", "90%", "94%", "50%"]} />
            <Bone h="1.875rem" sx={{ display: { md: "none" } }} />
          </SkeletonPanel>
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" } }}>
            {[0, 1].map((side) => (
              <SkeletonPanel key={side}>
                <Bone w="50%" h="1.125rem" />
                <Lines widths={["96%", "88%", "92%", "45%"]} />
                <Bone h="7rem" r="14px" />
              </SkeletonPanel>
            ))}
          </Box>
        </Box>
        <Box data-part="rail" sx={{ display: { xs: "none", md: "block" } }}>
          <SkeletonPanel>
            <Bone w="50%" h="1.125rem" />
            <Lines widths={["90%", "70%", "80%"]} />
            <Bone h="12rem" r="14px" />
            <Lines widths={["85%", "60%"]} />
            <Bone h="2.75rem" />
            <Bone h="2.75rem" />
          </SkeletonPanel>
        </Box>
      </Box>
    </Loading>
  );
}
