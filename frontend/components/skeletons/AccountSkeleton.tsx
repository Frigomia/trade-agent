import { Box } from "@mui/material";
import { Bone, Loading } from "@/components/ui/Placeholder";
import { Lines, Row, SkeletonPanel } from "./parts";

/** One row of a settings list: an icon and its label. */
function SettingRow({ divider = false, py = 2 }: { divider?: boolean; py?: number }) {
  return (
    <Row sx={{ py, borderBottom: divider ? "1px solid var(--line)" : 0 }}>
      <Bone w="1.25rem" h="1.25rem" />
      <Bone w="40%" />
    </Row>
  );
}

/** Account under its header, in the page's own two-column grid. */
export function AccountSkeleton() {
  return (
    <Loading
      shape="account"
      sx={{ display: "grid", gap: 2, maxWidth: 680, gridTemplateColumns: "minmax(0, 1fr)", alignItems: "start", "@media (min-width: 1280px)": { maxWidth: 1040, gridTemplateColumns: "minmax(0, 1fr) 340px" } }}
    >
      <Box sx={{ display: "grid", gap: 2 }}>
        <SkeletonPanel sx={{ p: "18px 20px" }}>
          <Row sx={{ gap: 1.75 }}>
            <Bone w="3rem" h="3rem" />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Lines widths={["5rem", "12rem"]} />
            </Box>
          </Row>
        </SkeletonPanel>
        <SkeletonPanel sx={{ p: "18px 20px" }}>
          <Bone w="8rem" h="1rem" />
          <Lines widths={["40%", "100%"]} />
          <Lines widths={["40%", "100%"]} h="0.5rem" />
          <Bone w="70%" h="1.5rem" sx={{ display: { md: "none" } }} />
        </SkeletonPanel>
        {/* The Claude key and Telegram panels. */}
        {[{ xs: "3.5rem", md: "3.5rem" }, { xs: "3rem", md: "1.5rem" }].map((control, panel) => (
          <SkeletonPanel key={panel} sx={{ p: "18px 20px" }}>
            <Bone w="7rem" h="1rem" />
            <Bone w="75%" />
            <Bone h={control} r="14px" />
          </SkeletonPanel>
        ))}
        <SkeletonPanel sx={{ p: "2px 20px", gap: 0 }}>
          <SettingRow divider />
          <SettingRow divider />
          <SettingRow />
        </SkeletonPanel>
      </Box>
      <Box sx={{ display: "grid", gap: 2 }}>
        {/* Change password: a row on phones, the open form on desktop. */}
        <SkeletonPanel sx={{ p: { xs: "2px 20px", md: "18px 20px" }, display: { xs: "block", md: "none" } }}>
          <SettingRow />
        </SkeletonPanel>
        <SkeletonPanel sx={{ p: "18px 20px", display: { xs: "none", md: "grid" } }}>
          <Bone w="9rem" h="1rem" />
          <Lines widths={["90%", "70%"]} />
          <Bone h="3.5rem" r="14px" />
          <Bone h="3.5rem" r="14px" />
          <Bone h="3.5rem" r="14px" />
          <Lines widths={["80%", "60%"]} />
          <Bone w="10rem" h="2.5rem" />
        </SkeletonPanel>
        <SkeletonPanel sx={{ p: "8px 12px", gap: 0 }}>
          <SettingRow py={3.5} />
          <SettingRow py={3.5} />
        </SkeletonPanel>
        <Bone h="2.75rem" />
      </Box>
    </Loading>
  );
}
