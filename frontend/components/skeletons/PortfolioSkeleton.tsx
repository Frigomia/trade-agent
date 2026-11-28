import { Box } from "@mui/material";
import { Bone, Loading } from "@/components/ui/Placeholder";
import { Lines, Row, SkeletonPanel } from "./parts";

const ROWS = [0, 1, 2, 3];

/** Portfolio under its tabs: the overview strip, the allocation panel and the holdings list. */
export function PortfolioSkeleton() {
  return (
    // On a phone the loaded subtitle gains a second line ("Updated today"), which moves everything down.
    <Loading shape="portfolio" sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2, mt: { xs: "19px", sm: 0 } }}>
      {/* Overview: three figures beside the value chart. */}
      <SkeletonPanel sx={{ p: { xs: "16px", md: "20px 24px" }, gap: { xs: 2.5, md: 3 }, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 1.4fr)" }, alignItems: "center" }}>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "14px 20px" }}>
          {[0, 1, 2].map((stat) => (
            <Box key={stat} sx={{ display: "grid", gap: 1, alignContent: "start" }}>
              <Bone w="70%" />
              <Bone w="80%" h="1.75rem" />
              <Bone w="90%" />
              <Bone w="60%" sx={{ display: { md: "none" } }} />
            </Box>
          ))}
        </Box>
        <Bone h={{ xs: "14.5rem", md: "13rem" }} r="14px" />
      </SkeletonPanel>
      {/* Allocation: the donut and its legend beside the largest positions. */}
      <SkeletonPanel sx={{ p: "20px 24px", gap: 2 }}>
        <Bone w="12rem" h="1rem" />
        <Bone w="18rem" sx={{ display: { xs: "none", md: "block" } }} />
        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1.5fr) minmax(0, 1fr)" }, alignItems: "start" }}>
          <Box sx={{ display: "grid", gap: 1.75, minWidth: 0 }}>
            <Bone w="18rem" h="2.75rem" />
            <Box sx={{ display: "flex", gap: 3.5, alignItems: "center", flexWrap: "wrap" }}>
              <Bone w="11rem" h="11rem" />
              <Box sx={{ flex: 1, minWidth: "12rem", display: "grid", gap: "2px" }}>
                {ROWS.map((row) => (
                  <Row key={row} sx={{ minHeight: 44 }}>
                    <Bone w="0.75rem" h="0.75rem" r="4px" />
                    <Bone w="60%" sx={{ flexShrink: 1 }} />
                  </Row>
                ))}
              </Box>
            </Box>
          </Box>
          <Box sx={{ minWidth: 0, borderLeft: { md: "1px solid var(--line)" }, pl: { md: 3 }, borderTop: { xs: "1px solid var(--line)", md: 0 }, pt: { xs: 2, md: 0 }, display: "grid", gap: 1.5 }}>
            <Bone w="9rem" />
            {ROWS.map((row) => (
              <Row key={row}>
                <Bone w="1.75rem" h="1.75rem" />
                <Bone w="3rem" />
                <Bone h="0.375rem" sx={{ flexShrink: 1 }} />
                <Bone w="3rem" />
              </Row>
            ))}
          </Box>
        </Box>
        <Bone w="70%" />
        <Bone w="45%" sx={{ display: { xs: "none", md: "block" } }} />
      </SkeletonPanel>
      <SkeletonPanel sx={{ p: "12px 18px 8px", gap: 0, mt: 0.5 }}>
        <Bone w="9rem" h="1rem" sx={{ my: 1 }} />
        {ROWS.map((row) => (
          <Row key={row} sx={{ py: 2.25, borderBottom: "1px solid var(--line)" }}>
            <Bone w="2.125rem" h="2.125rem" />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Lines widths={["4rem", "9rem"]} />
              {/* A phone puts shares, weight and target under the name. */}
              <Bone w="75%" sx={{ mt: 1, display: { md: "none" } }} />
            </Box>
            <Bone w="5rem" h="1.25rem" />
          </Row>
        ))}
      </SkeletonPanel>
    </Loading>
  );
}
