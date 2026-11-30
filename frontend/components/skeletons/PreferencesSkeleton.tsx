import type { ReactNode } from "react";
import { Box } from "@mui/material";
import { Bone, Loading } from "@/components/ui/Placeholder";
import { SettingsCard } from "@/components/ui/SettingsCard";
import { FormWithSide } from "@/components/ui/SettingsLayout";
import { Lines, Row } from "./parts";

/** One preferences card: its name and the shape of its control. */
function Part({ hint = false, children }: { hint?: boolean; children: ReactNode }) {
  return (
    <SettingsCard title={<Bone w="9rem" h="1rem" />} hint={hint ? <Bone w="12rem" /> : undefined}>
      {children}
    </SettingsCard>
  );
}

/** Preferences under its header, card by card in the page's own two columns. */
export function PreferencesSkeleton() {
  return (
    <Loading shape="preferences">
      <FormWithSide
        form={
          <>
            {/* Risk tolerance: the three-way control. */}
            <Part hint>
              <Bone w="100%" h={{ xs: "3.25rem", md: "2.75rem" }} />
            </Part>
            {/* Sectors to avoid: chips, then the field and its button. */}
            <Part>
              <Row sx={{ flexWrap: "wrap", gap: 1 }}>
                <Bone w="6rem" h={{ xs: "2.75rem", md: "2.25rem" }} />
                <Bone w="7rem" h={{ xs: "2.75rem", md: "2.25rem" }} />
              </Row>
              <Row>
                <Bone w="100%" h="2.75rem" r="14px" sx={{ flexShrink: 1 }} />
                <Bone w="5rem" h="2.75rem" />
              </Row>
            </Part>
            {/* Notes: the text box. */}
            <Part>
              <Bone w="100%" h="6rem" r="14px" />
            </Part>
            {/* Contribution plan: two fields. */}
            <Part hint>
              <Row sx={{ flexWrap: "wrap", gap: 2 }}>
                {[0, 1].map((field) => (
                  <Box key={field} sx={{ display: "grid", gap: 1.5, width: { xs: "100%", md: "16rem" } }}>
                    <Bone h="3.5rem" r="14px" />
                    <Bone w="80%" />
                  </Box>
                ))}
              </Row>
            </Part>
          </>
        }
        side={
          <>
            {/* Appearance. */}
            <Part hint>
              <Bone w="100%" h="3.25rem" />
            </Part>
            {/* The two automatic-run switches. */}
            <Part hint>
              {[0, 1].map((item) => (
                <Row key={item} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Lines widths={["55%", "80%"]} />
                  </Box>
                  <Bone w="3rem" h="1.5rem" />
                </Row>
              ))}
            </Part>
          </>
        }
      />
    </Loading>
  );
}
