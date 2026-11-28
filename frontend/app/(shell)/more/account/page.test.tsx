import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";

const mutateMock = vi.fn();
vi.mock("swr", async (orig) => ({ ...(await orig<typeof import("swr")>()), mutate: (...a: unknown[]) => mutateMock(...a) }));
const apiFetch = vi.fn();
vi.mock("@/lib/api/client", () => ({ apiFetch: (...a: unknown[]) => apiFetch(...a) }));
const signOut = vi.fn();
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth: { signOut } }) }));
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/account/ChangePasswordForm", () => ({ ChangePasswordForm: () => "change-password" }));
vi.mock("@/components/account/DataActions", () => ({ DataActions: ({ email }: { email: string }) => `data-actions:${email}` }));

vi.mock("@/components/account/ClaudeKeyPanel", () => ({ ClaudeKeyPanel: () => "claude-key-panel" }));

vi.mock("@/components/account/TelegramPanel", () => ({ TelegramPanel: () => <div>telegram-panel</div> }));

import AccountPage from "./page";

function renderFresh() {
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <AccountPage />
    </SWRConfig>,
  );
}

describe("AccountPage", () => {
  beforeEach(() => {
    apiFetch.mockReset();
    signOut.mockReset();
    mutateMock.mockReset();
    push.mockReset();
    apiFetch.mockImplementation(async (path: string) =>
      path === "/me"
        ? { email: "me@example.com", role: "user", status: "active" }
        : { analysis_runs: { used: 2, limit: 10 }, chat_messages: { used: 1, limit: 50 } },
    );
  });

  it("shows the email, usage, section links and the child sections", async () => {
    renderFresh();
    expect(await screen.findByText("me@example.com")).toBeInTheDocument();
    expect(await screen.findByText("2 / 10")).toBeInTheDocument();
    expect(screen.getByText("Signed in as")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Account links" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /track record/i })).toHaveAttribute("href", "/more/track-record");
    expect(screen.getByRole("link", { name: "Signal backtest" })).toHaveAttribute("href", "/more/backtests");
    expect(screen.getByRole("link", { name: /preferences/i })).toHaveAttribute("href", "/more/preferences");
    fireEvent.click(screen.getByRole("button", { name: /change password/i }));
    expect(screen.getByText("change-password")).toBeInTheDocument();
    expect(screen.getByText("data-actions:me@example.com")).toBeInTheDocument();
    expect(screen.getByText("claude-key-panel")).toBeInTheDocument();
    expect(screen.getByText("telegram-panel")).toBeInTheDocument();
  });

  it("signs out and returns to login", async () => {
    signOut.mockResolvedValue({});
    renderFresh();
    await screen.findByText("me@example.com");
    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/login"));
    expect(signOut).toHaveBeenCalled();
    expect(mutateMock).toHaveBeenCalledWith(expect.any(Function), undefined, { revalidate: false });
    expect(mutateMock.mock.invocationCallOrder[0]).toBeLessThan(signOut.mock.invocationCallOrder[0]);
  });

  it("shows an error when the account cannot load", async () => {
    apiFetch.mockRejectedValue(new Error("boom"));
    renderFresh();
    expect(await screen.findByText(/could not load your account/i)).toBeInTheDocument();
  });

  it("does not render data actions when the account cannot load", async () => {
    apiFetch.mockRejectedValue(new Error("boom"));
    renderFresh();
    await screen.findByText(/could not load your account/i);
    expect(screen.queryByText(/data-actions/)).not.toBeInTheDocument();
  });
  it("loads with a skeleton of the page", () => {
    apiFetch.mockImplementation(() => new Promise(() => {}));
    renderFresh();

    expect(screen.getByRole("heading", { level: 1, name: "Account" })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Loading" }).querySelector('[data-shape="account"]')).not.toBeNull();
  });

  it("drops the skeleton when the read fails", async () => {
    apiFetch.mockImplementation(async () => { throw new Error("down"); });
    renderFresh();

    expect(await screen.findByText("Could not load your account.")).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Loading" })).not.toBeInTheDocument();
  });
});

describe("AccountPage without an email", () => {
  it("stops showing the skeleton once the account is read", async () => {
    apiFetch.mockImplementation(async (path: string) =>
      path === "/me" ? { email: "", role: "user", status: "active" } : { analysis_runs: { used: 0, limit: 1 }, chat_messages: { used: 0, limit: 1 } },
    );
    renderFresh();

    await waitFor(() => expect(screen.queryByRole("status", { name: "Loading" })).not.toBeInTheDocument());
  });
});
