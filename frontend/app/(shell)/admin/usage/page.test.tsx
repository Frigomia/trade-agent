import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { AdminUserOut } from "@/lib/api/admin-types";

const apiFetch = vi.fn();
vi.mock("@/lib/api/client", () => ({ apiFetch: (...args: unknown[]) => apiFetch(...args) }));

import AdminUsagePage from "./page";

function renderFresh(ui: React.ReactElement) {
  return render(<SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>{ui}</SWRConfig>);
}

const USERS: AdminUserOut[] = [
  {
    id: "u1",
    email: "a@example.com",
    role: "user",
    status: "active",
    created_at: "2026-01-01T00:00:00",
    invited_at: null,
    invite_expires_at: null,
    accepted_terms_at: "2026-01-02T00:00:00",
    last_seen_at: null,
    monthly_analysis_limit: 100,
    monthly_analysis_used: 7,
    monthly_chat_limit: 500,
    monthly_chat_used: 42,
    claude_key_state: "none",
  },
];

describe("AdminUsagePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const serve = (overrides: Record<string, unknown> = {}) =>
    apiFetch.mockImplementation(async (path: string, init?: { method?: string }) => {
      if (path in overrides) return overrides[path];
      if (path === "/admin/limit-defaults") return { analysis_limit: 100, chat_limit: 500 };
      if (path === "/admin/users") return USERS;
      throw new Error(`unexpected ${init?.method ?? "GET"} ${path}`);
    });

  it("shows each user's usage against their effective limit", async () => {
    serve();
    renderFresh(<AdminUsagePage />);

    await waitFor(() => expect(screen.getByText("a@example.com")).toBeInTheDocument());
    expect(screen.getByText("7 / 100")).toBeInTheDocument();
    expect(screen.getByText("42 / 500")).toBeInTheDocument();
  });

  it("names each meter and marks a person at their limit with a word", async () => {
    serve({ "/admin/users": [{ ...USERS[0], monthly_analysis_used: 100 }] });
    renderFresh(<AdminUsagePage />);

    const meter = await screen.findByRole("progressbar", { name: "a@example.com, analysis runs" });
    expect(meter).toHaveAttribute("aria-valuetext", "100 of 100");
    expect(screen.getByText("At limit")).toBeInTheDocument();
  });

  it("totals the month's usage across people", async () => {
    serve({ "/admin/users": [USERS[0], { ...USERS[0], id: "u2", email: "b@example.com", monthly_analysis_used: 3, monthly_chat_used: 8 }] });
    renderFresh(<AdminUsagePage />);

    expect(await screen.findByText("10 runs")).toBeInTheDocument();
    expect(screen.getByText("50 messages")).toBeInTheDocument();
  });

  it("sums up the month beside the table, counting people near or at a limit", async () => {
    serve({ "/admin/users": [USERS[0], { ...USERS[0], id: "u2", email: "b@example.com", monthly_analysis_used: 100 }, { ...USERS[0], id: "u3", email: "c@example.com", monthly_chat_used: 480 }] });
    renderFresh(<AdminUsagePage />);

    const month = await screen.findByRole("region", { name: "This month" });
    await waitFor(() => expect(month).toHaveTextContent("Analysis runs114"));
    expect(month).toHaveTextContent("Chat messages564");
    expect(month).toHaveTextContent("People near or at a limit2");
  });

  it("shows no totals of zero before the users are read", () => {
    apiFetch.mockImplementation(() => new Promise(() => {}));
    renderFresh(<AdminUsagePage />);

    expect(screen.getByRole("region", { name: "This month" })).not.toHaveTextContent("0");
  });

  // One unbroken address made the table wider than its column.
  it("lets a long address break, so the table fits beside the summary", async () => {
    serve();
    renderFresh(<AdminUsagePage />);

    expect(getComputedStyle(await screen.findByText("a@example.com")).overflowWrap).toBe("anywhere");
  });

  it("drops the month summary when the users cannot be read, rather than loading for ever", async () => {
    apiFetch.mockImplementation(async (path: string) => {
      if (path === "/admin/limit-defaults") return { analysis_limit: 100, chat_limit: 500 };
      throw new Error("down");
    });
    renderFresh(<AdminUsagePage />);

    expect(await screen.findByText("Could not load usage.")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "This month" })).not.toBeInTheDocument();
  });

  // A sticky column taller than the window would keep its Save button off screen.
  it("lets the sticky side column scroll in a short window", () => {
    apiFetch.mockImplementation(() => new Promise(() => {}));
    renderFresh(<AdminUsagePage />);

    // jsdom's window is narrower than 1180px, so the rule is read from the stylesheet.
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("").replace(/\s/g, "");
    const sticky = css.split("@media").find((block) => block.startsWith("(min-width:1180px)") && block.includes("position:sticky"));
    expect(sticky).toContain("max-height:calc(100vh-48px)");
    expect(sticky).toContain("overflow-y:auto");
  });

  it("keeps the privacy note as plain text, not an alert", () => {
    apiFetch.mockImplementation(() => new Promise(() => {}));
    renderFresh(<AdminUsagePage />);

    expect(screen.getByText(/you manage access, not data.*never what they asked or received/i)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the default limits and saves new ones", async () => {
    serve({ "/admin/limit-defaults": { analysis_limit: 100, chat_limit: 500 } });
    renderFresh(<AdminUsagePage />);

    const analysis = await screen.findByLabelText("Analysis runs");
    expect(analysis).toHaveValue(100);
    fireEvent.change(analysis, { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Save defaults" }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("/admin/limit-defaults", {
        method: "PUT",
        body: JSON.stringify({ analysis_limit: 20, chat_limit: 500 }),
      }),
    );
    expect(await screen.findByText("Saved")).toBeInTheDocument();
  });

  it("refuses a negative or non-integer default without calling the API", async () => {
    serve();
    renderFresh(<AdminUsagePage />);

    fireEvent.change(await screen.findByLabelText("Chat messages"), { target: { value: "-3" } });
    fireEvent.click(screen.getByRole("button", { name: "Save defaults" }));

    expect(await screen.findByText(/whole numbers, zero or more/i)).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalledWith("/admin/limit-defaults", expect.objectContaining({ method: "PUT" }));
  });

  it("shows an inline error when the usage list fails to load", async () => {
    apiFetch.mockRejectedValue(new Error("Forbidden"));
    renderFresh(<AdminUsagePage />);


    await waitFor(() => expect(screen.getByText(/could not load usage/i)).toBeInTheDocument());
  });
  it("shows no totals before the users are read", () => {
    apiFetch.mockImplementation(() => new Promise(() => {}));
    renderFresh(<AdminUsagePage />);

    expect(screen.queryByText("Total")).not.toBeInTheDocument();
    expect(document.querySelector('[data-shape="usage"]')).not.toBeNull();
    expect(document.querySelector('[data-shape="default-limits"]')).not.toBeNull();
  });

  it("drops the skeleton when the users cannot be read", async () => {
    apiFetch.mockImplementation(async (path: string) => {
      if (path === "/admin/limit-defaults") return { analysis_limit: 100, chat_limit: 500 };
      throw new Error("down");
    });
    renderFresh(<AdminUsagePage />);

    expect(await screen.findByText(/could not load usage/i)).toBeInTheDocument();
    expect(document.querySelector('[data-shape="usage"]')).toBeNull();
    expect(screen.queryByText("Total")).not.toBeInTheDocument();
  });
});
