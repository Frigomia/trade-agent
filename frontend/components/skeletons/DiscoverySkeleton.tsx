import { Box } from "@mui/material";
import { Bone, Loading } from "@/components/ui/Placeholder";
import { IDEA_GRID, IDEA_ROOMY } from "@/lib/discovery";
import { Lines, Row, SkeletonPanel } from "./parts";

/** An idea's logo, name and price, as both idea cards lead with. In a card the price drops by the card's width. */
function IdeaHead({ logo, card = false }: { logo: string; card?: boolean }) {
  return (
    <Row sx={{ flexWrap: card ? "wrap" : { xs: "wrap", sm: "nowrap" }, ...(card && { [IDEA_ROOMY]: { flexWrap: "nowrap" } }) }}>
      <Bone w={logo} h={logo} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Lines widths={["70%", "45%"]} />
      </Box>
      <Box sx={{ display: "grid", gap: 1, ...(card ? { width: "100%", [IDEA_ROOMY]: { width: "7rem", justifyItems: "end" } } : { width: { xs: "100%", sm: "7rem" }, justifyItems: { sm: "end" } }) }}>
        <Bone w="7rem" h="1.5rem" />
        <Bone w="5rem" />
      </Box>
    </Row>
  );
}

/** Confidence, risk and the other small chips under an idea's name. */
function Chips() {
  return (
    <Row sx={{ flexWrap: "wrap", gap: 1 }}>
      <Bone w="8rem" h="1.75rem" />
      <Bone w="7rem" h="1.75rem" />
    </Row>
  );
}

/** Today's discovery section: the scan bar, the top idea, then the other ideas side by side. */
export function DiscoverySkeleton() {
  return (
    <Loading shape="discovery" sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2 }}>
      <SkeletonPanel
        sx={{ p: { xs: "14px 16px", md: "10px 14px" }, gridTemplateColumns: { xs: "auto minmax(0, 1fr)", md: "auto minmax(0, 1fr) auto" }, alignItems: "center", alignContent: "center" }}
      >
        <Bone w="2.125rem" h="2.125rem" r="12px" />
        <Bone w="60%" h={{ xs: "3.5rem", md: "0.75rem" }} r="14px" />
        <Box sx={{ gridColumn: { xs: "1 / -1", md: "auto" }, display: "grid", gap: 1, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "8rem 8rem" } }}>
          <Bone h={{ xs: "2.75rem", md: "2.25rem" }} />
          <Bone h={{ xs: "2.75rem", md: "2.25rem" }} />
        </Box>
      </SkeletonPanel>
      <Bone w="9rem" h="1rem" sx={{ mt: 1 }} />
      {/* The top idea: its head, chips, the research summary and the way into it. */}
      <SkeletonPanel sx={{ p: { xs: 2, md: 3 }, gap: 2 }}>
        <IdeaHead logo="3.5rem" />
        <Chips />
        {/* Country and sector. */}
        <Bone w="14rem" />
        <Box sx={{ display: "flex", flexWrap: { xs: "wrap", md: "nowrap" }, alignItems: "center", gap: 2 }}>
          <Box sx={{ flex: { xs: "1 1 100%", md: 1 }, minWidth: 0, border: "1px dashed var(--line2)", borderRadius: "14px", p: { xs: "12px 14px", md: "14px 16px" } }}>
            <Lines widths={["80%", "95%", "70%", "85%", "60%", "40%"]} />
            <Bone w="30%" sx={{ mt: 1, display: { xs: "none", md: "block" } }} />
          </Box>
          <Bone w={{ xs: "3rem", md: "3.5rem" }} h={{ xs: "3rem", md: "3.5rem" }} />
        </Box>
        <Bone w="9rem" h="1.75rem" />
      </SkeletonPanel>
      <Bone w="11rem" h="1rem" sx={{ mt: 1 }} />
      <Box sx={IDEA_GRID}>
        {[0, 1, 2].map((card) => (
          <SkeletonPanel key={card} sx={{ containerType: "inline-size" }}>
            <IdeaHead logo="2.5rem" card />
            <Chips />
            <Lines widths={["100%", "92%", "80%", "60%"]} />
            <Row sx={{ justifyContent: "space-between" }}>
              <Bone w="8rem" />
              <Bone w="4rem" h="1.75rem" />
            </Row>
          </SkeletonPanel>
        ))}
      </Box>
    </Loading>
  );
}
