import type { ReactNode } from "react";
import { Box, type SxProps, type Theme } from "@mui/material";
import { Bone, Loading } from "@/components/ui/Placeholder";
import { Sheet, SheetRow } from "@/components/ui/SettingsSheet";
import { Lines, Row } from "./parts";

const ON_PHONE = { display: { xs: "grid", md: "none" } } as const;
const ON_COMPUTER = { display: { xs: "none", md: "grid" } } as const;

/** One row of a settings list: an icon and its label. */
function SettingRow({ divider = false }: { divider?: boolean }) {
  return (
    <Row sx={{ py: 2, borderBottom: divider ? "1px solid var(--line)" : 0 }}>
      <Bone w="1.25rem" h="1.25rem" />
      <Bone w="40%" />
    </Row>
  );
}

/** A sheet row with its name as a grey line. */
function Part({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <SheetRow title={<Bone w="7rem" h="1rem" />} sx={sx}>
      {children}
    </SheetRow>
  );
}

/** Account under its header, in the page's own sheet of rows. */
export function AccountSkeleton() {
  return (
    <Loading shape="account">
      <Sheet>
        <Part>
          <Row sx={{ gap: 1.75 }}>
            <Bone w="3rem" h="3rem" />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Lines widths={["5rem", "12rem"]} />
            </Box>
          </Row>
        </Part>
        <Part>
          <Lines widths={["40%", "100%"]} />
          <Lines widths={["40%", "100%"]} h="0.5rem" />
        </Part>
        {/* The Claude key, then Telegram. */}
        <Part>
          <Bone w="75%" />
          <Bone h="2.75rem" r="14px" />
        </Part>
        <Part>
          <Bone w="75%" />
          <Lines widths={["90%", "70%", "80%"]} />
          <Bone w="10rem" h="2.75rem" r="14px" />
        </Part>
        {/* The links and the folded password row, on a phone only. */}
        <Part sx={ON_PHONE}>
          <Box>
            <SettingRow divider />
            <SettingRow divider />
            <SettingRow />
          </Box>
        </Part>
        <SheetRow sx={[ON_PHONE, { py: 0.5 }]}>
          <SettingRow />
        </SheetRow>
        {/* The open password form, on a computer. */}
        <Part sx={ON_COMPUTER}>
          <Row sx={{ gap: 1.5 }}>
            <Bone h="3.5rem" r="14px" sx={{ flexShrink: 1 }} />
            <Bone h="3.5rem" r="14px" sx={{ flexShrink: 1 }} />
            <Bone h="3.5rem" r="14px" sx={{ flexShrink: 1 }} />
          </Row>
          <Bone w="10rem" h="2.75rem" />
        </Part>
        <Part>
          <Row sx={{ flexWrap: "wrap", gap: 1 }}>
            <Bone w="9rem" h="2.75rem" r="14px" />
            <Bone w="9rem" h="2.75rem" r="14px" />
            <Bone w="9rem" h="2.75rem" r="14px" />
          </Row>
        </Part>
      </Sheet>
    </Loading>
  );
}
