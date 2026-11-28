import type { ReactNode } from "react";
import { Box } from "@mui/material";
import { Bone, Loading } from "@/components/ui/Placeholder";
import { Lines, Row, SkeletonPanel } from "./parts";

/** One preferences section: its title and, below, the shape of its control. */
function Section({ hint = false, children }: { hint?: boolean; children: ReactNode }) {
  return (
    <SkeletonPanel sx={{ p: "20px 24px" }}>
      <Bone w="9rem" h="1rem" />
      {hint && <Bone w="70%" />}
      {children}
    </SkeletonPanel>
  );
}

/** Preferences under its header, section by section as the form has them. */
export function PreferencesSkeleton() {
  return (
    <Loading shape="preferences" sx={{ display: "grid", gap: 2, maxWidth: 760 }}>
      {/* Risk tolerance: the three-way control. */}
      <Section hint>
        <Bone h={{ xs: "3.25rem", md: "2.75rem" }} />
      </Section>
      {/* Sectors to avoid: chips, then the field and its button. */}
      <Section>
        <Row sx={{ flexWrap: "wrap", gap: 1 }}>
          <Bone w="6rem" h={{ xs: "2.75rem", md: "2.25rem" }} />
          <Bone w="7rem" h={{ xs: "2.75rem", md: "2.25rem" }} />
        </Row>
        <Row>
          <Bone h="4.75rem" r="14px" sx={{ flexShrink: 1 }} />
          <Bone w="5rem" h="2.75rem" />
        </Row>
      </Section>
      {/* Notes: the text box. */}
      <Section>
        <Bone h="7.5rem" r="14px" />
      </Section>
      {/* Contribution plan: two fields. */}
      <Section hint>
        {/* The hint wraps to more lines. */}
        <Bone w="45%" />
        <Box sx={{ display: { xs: "grid", md: "none" }, gap: 1.5 }}>
          <Bone w="85%" />
          <Bone w="60%" />
        </Box>
        <Row sx={{ flexWrap: "wrap", gap: 2 }}>
          {[0, 1].map((field) => (
            <Box key={field} sx={{ display: "grid", gap: 1.5, width: { xs: "100%", md: "16rem" } }}>
              <Bone h="3.5rem" r="14px" />
              <Bone w="80%" />
            </Box>
          ))}
        </Row>
      </Section>
      {/* Appearance. */}
      <Section>
        <Bone w={{ xs: "100%", md: "16rem" }} h="3.25rem" />
      </Section>
      {/* The two automatic-run switches. */}
      {[0, 1].map((item) => (
        <SkeletonPanel key={item} sx={{ p: "20px 24px" }}>
          <Row sx={{ justifyContent: "space-between" }}>
            <Bone w="55%" h="1rem" />
            <Bone w="3rem" h="1.5rem" />
          </Row>
          <Bone w="80%" />
          {item === 1 && <Bone w="50%" sx={{ display: { xs: "none", md: "block" } }} />}
          {/* The explanations run longer on a phone, most of all the second. */}
          <Box sx={{ display: { xs: "block", md: "none" } }}>
            <Lines widths={item === 0 ? ["95%", "55%"] : ["95%", "88%", "92%", "80%", "40%"]} />
          </Box>
        </SkeletonPanel>
      ))}
    </Loading>
  );
}
