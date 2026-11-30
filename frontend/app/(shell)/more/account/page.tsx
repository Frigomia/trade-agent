"use client";

import { useState, type ElementType } from "react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { ChevronRight, History, ListChecks, Lock, LogOut, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import useSWR, { mutate } from "swr";
import { Alert, Box, Button, Typography, useMediaQuery, useTheme } from "@mui/material";
import { ChangePasswordForm } from "@/components/account/ChangePasswordForm";
import { ClaudeKeyPanel } from "@/components/account/ClaudeKeyPanel";
import { TelegramPanel } from "@/components/account/TelegramPanel";
import { DataActions } from "@/components/account/DataActions";
import { UsageSummary } from "@/components/account/UsageSummary";
import { apiFetch } from "@/lib/api/client";
import { createClient } from "@/lib/supabase/client";
import type { Usage } from "@/lib/usage";
import { useAction } from "@/lib/useAction";
import { Avatar } from "@/components/ui/Avatar";
import { SettingsCard } from "@/components/ui/SettingsCard";
import { AccountColumns } from "@/components/ui/SettingsLayout";
import { AccountSkeleton } from "@/components/skeletons/AccountSkeleton";
import { PageHeader } from "@/components/shell/PageHeader";
import { BACKTEST_LABEL } from "@/components/shell/navItems";

const LINKS = [
  { href: "/more/track-record", label: "Track record", icon: ListChecks },
  { href: "/more/backtests", label: BACKTEST_LABEL, icon: History },
  { href: "/more/preferences", label: "Preferences", icon: SlidersHorizontal },
];

// A settings-list row: muted icon, label, chevron. Renders as a link or a button via `component`.
function SettingsRow({
  icon: Icon,
  label,
  open,
  ...rest
}: {
  icon: LucideIcon;
  label: string;
  open?: boolean;
  component: ElementType;
  href?: string;
  type?: "button";
  onClick?: () => void;
  "aria-expanded"?: boolean;
}) {
  return (
    <Box
      {...rest}
      sx={{
        all: "unset",
        boxSizing: "border-box",
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        minHeight: 52,
        py: 1,
        cursor: "pointer",
        color: "var(--text)",
        borderBottom: "1px solid var(--line)",
        "&:last-of-type": { borderBottom: 0 },
      }}
    >
      <Icon size={18} color="var(--muted)" />
      <Box component="span" sx={{ flex: 1, color: "var(--text)" }}>
        {label}
      </Box>
      <ChevronRight size={18} color="var(--muted)" style={{ transform: open ? "rotate(90deg)" : undefined }} />
    </Box>
  );
}

export default function AccountPage() {
  const router = useRouter();
  const isDesktop = useMediaQuery(useTheme().breakpoints.up("md"));
  const [passwordOpen, setPasswordOpen] = useState(false);
  const { run, submitting, error } = useAction();
  const { data: me, error: meError } = useSWR<{ email: string }>("/me", apiFetch);
  const { data: usage, error: usageError } = useSWR<Usage>("/me/usage", apiFetch);

  function handleSignOut() {
    void run(async () => {
      await mutate(() => true, undefined, { revalidate: false });
      await createClient().auth.signOut();
      router.push("/login");
    });
  }

  return (
    <Box>
      <PageHeader title="Account" />
      {meError && <Alert severity="error">Could not load your account.</Alert>}
      {!meError && !me && <AccountSkeleton />}
      {!meError && me?.email && (
        <AccountColumns
          profile={
            <SettingsCard title="Profile">
              <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.75 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.75, flex: "1 1 220px", minWidth: 0 }}>
                  <Avatar email={me.email} size={48} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontSize: "0.75rem", color: "var(--muted)" }}>Signed in as</Typography>
                    <Typography sx={{ fontSize: "0.9375rem", fontWeight: 650, overflowWrap: "anywhere" }}>{me.email}</Typography>
                  </Box>
                </Box>
                <Button variant="outlined" startIcon={<LogOut size={18} />} onClick={handleSignOut} disabled={submitting} sx={{ ml: "auto" }}>
                  Sign out
                </Button>
              </Box>
              {error && <Alert severity="error">{error}</Alert>}
            </SettingsCard>
          }
          main={
            <>
              {usage && <UsageSummary usage={usage} />}
              {usageError && (
                <SettingsCard title="Your usage">
                  <Alert severity="error">Could not load your usage.</Alert>
                </SettingsCard>
              )}
              <ClaudeKeyPanel />
              <TelegramPanel />
            </>
          }
          rest={
            <>
              {/* A computer has these links in the sidebar, and room to show the password form. */}
              {!isDesktop && (
                <>
                  <SettingsCard component="nav" aria-label="Account links" sx={{ py: 0.25, gap: 0 }}>
                    {LINKS.map((l) => (
                      <SettingsRow key={l.href} icon={l.icon} label={l.label} component={Link} href={l.href} />
                    ))}
                  </SettingsCard>
                  <SettingsCard sx={{ py: 0.25, gap: 0 }}>
                    <Box>
                      <SettingsRow
                        icon={Lock}
                        label="Change password"
                        component="button"
                        type="button"
                        aria-expanded={passwordOpen}
                        onClick={() => setPasswordOpen((open) => !open)}
                        open={passwordOpen}
                      />
                      {passwordOpen && (
                        <Box sx={{ pb: 2 }}>
                          <ChangePasswordForm />
                        </Box>
                      )}
                    </Box>
                  </SettingsCard>
                </>
              )}
              {isDesktop && (
                <SettingsCard title="Change password">
                  <ChangePasswordForm />
                </SettingsCard>
              )}
              <SettingsCard title="Your data" hint="Export, import or delete what you entered.">
                <DataActions email={me.email} />
              </SettingsCard>
            </>
          }
        />
      )}
    </Box>
  );
}
