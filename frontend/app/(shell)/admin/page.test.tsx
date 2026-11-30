import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { AdminUserOut } from "@/lib/api/admin-types";

const apiFetch = vi.fn();
// The class must be created inside vi.hoisted (not as a plain top-level `class` statement) —
// vi.mock's factory is hoisted above the import of "./page", which transitively imports
// "@/lib/api/client" and triggers the factory before a plain top-level class declaration would
// have run, throwing a "Cannot access before initialization" TDZ error.
const { FakeApiError } = vi.hoisted(() => {
  class FakeApiError extends Error {
    status: number;
    detail: string;
    constructor(status: number, detail: string) {
      super(detail);
      this.status = status;
      this.detail = detail;
    }
  }
  return { FakeApiError };
});
vi.mock("@/lib/api/client", () => ({
  apiFetch: (...args: unknown[]) => apiFetch(...args),
  ApiError: FakeApiError,
}));

// Only the wide query matches when a test says so; each test starts narrow.
let wide = false;
vi.mock("@mui/material", async (orig) => ({
  ...(await orig<typeof import("@mui/material")>()),
  useMediaQuery: (query: unknown) => wide && query === "(min-width: 1180px)",
}));

import AdminPage from "./page";

function renderFresh(ui: React.ReactElement) {
  // A fresh SWR cache per test — the module-level default cache otherwise leaks state
  // between tests using the same key ("/admin/users").
  return render(<SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>{ui}</SWRConfig>);
}

const USERS: AdminUserOut[] = [
  {
    id: "u1",
    email: "active@example.com",
    role: "user",
    status: "active",
    created_at: "2026-01-01T00:00:00",
    invited_at: null,
    invite_expires_at: null,
    accepted_terms_at: "2026-01-02T00:00:00",
    last_seen_at: "2026-01-03T00:00:00",
    monthly_analysis_limit: 100,
    monthly_analysis_used: 5,
    monthly_chat_limit: 500,
    monthly_chat_used: 10,
    claude_key_state: "ok",
  },
  {
    id: "u2",
    email: "invited@example.com",
    role: "user",
    status: "invited",
    created_at: "2026-01-01T00:00:00",
    invited_at: "2026-01-01T00:00:00",
    invite_expires_at: "2026-01-02T00:00:00",
    accepted_terms_at: null,
    last_seen_at: null,
    monthly_analysis_limit: 100,
    monthly_analysis_used: 0,
    monthly_chat_limit: 500,
    monthly_chat_used: 0,
    claude_key_state: "none",
  },
  {
    id: "u3",
    email: "disabled@example.com",
    role: "user",
    status: "disabled",
    created_at: "2026-01-01T00:00:00",
    invited_at: null,
    invite_expires_at: null,
    accepted_terms_at: "2026-01-02T00:00:00",
    last_seen_at: "2026-01-03T00:00:00",
    monthly_analysis_limit: 100,
    monthly_analysis_used: 0,
    monthly_chat_limit: 500,
    monthly_chat_used: 0,
    claude_key_state: "needs_attention",
  },
];

describe("AdminPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists every user returned by GET /admin/users", async () => {
    apiFetch.mockResolvedValue(USERS);
    renderFresh(<AdminPage />);

    await waitFor(() => expect(screen.getByText("active@example.com")).toBeInTheDocument());
    expect(screen.getByText("invited@example.com")).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith("/admin/users");
  });

  it("resends an invite and refetches the list", async () => {
    apiFetch.mockResolvedValueOnce(USERS).mockResolvedValueOnce(undefined).mockResolvedValueOnce(USERS);
    renderFresh(<AdminPage />);

    await waitFor(() => expect(screen.getByText("invited@example.com")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /resend/i }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("/admin/users/u2/resend", expect.objectContaining({ method: "POST" })),
    );
  });

  it("shows the backend's error detail inline when a resend fails", async () => {
    apiFetch
      .mockResolvedValueOnce(USERS)
      .mockRejectedValueOnce(new FakeApiError(409, "Invite already pending"));
    renderFresh(<AdminPage />);

    await waitFor(() => expect(screen.getByText("invited@example.com")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /resend/i }));

    await waitFor(() => expect(screen.getByText("Invite already pending")).toBeInTheDocument());
  });

  it("revokes an invite and refetches the list", async () => {
    apiFetch.mockResolvedValueOnce(USERS).mockResolvedValueOnce(undefined).mockResolvedValueOnce(USERS);
    renderFresh(<AdminPage />);

    await waitFor(() => expect(screen.getByText("invited@example.com")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /revoke/i }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("/admin/users/u2/revoke", expect.objectContaining({ method: "POST" })),
    );
  });

  it("enables a disabled user and refetches the list", async () => {
    apiFetch.mockResolvedValueOnce(USERS).mockResolvedValueOnce(undefined).mockResolvedValueOnce(USERS);
    renderFresh(<AdminPage />);

    await waitFor(() => expect(screen.getByText("disabled@example.com")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /enable/i }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("/admin/users/u3/enable", expect.objectContaining({ method: "POST" })),
    );
  });

  it("filters the list by status via the filter chips", async () => {
    apiFetch.mockResolvedValue(USERS);
    renderFresh(<AdminPage />);

    await waitFor(() => expect(screen.getByText("active@example.com")).toBeInTheDocument());
    expect(screen.getByText("invited@example.com")).toBeInTheDocument();
    expect(screen.getByText("disabled@example.com")).toBeInTheDocument();

    fireEvent.click(screen.getByText(/^Active/));

    await waitFor(() => {
      expect(screen.getByText("active@example.com")).toBeInTheDocument();
      expect(screen.queryByText("invited@example.com")).not.toBeInTheDocument();
      expect(screen.queryByText("disabled@example.com")).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByText(/^All/));

    await waitFor(() => {
      expect(screen.getByText("active@example.com")).toBeInTheDocument();
      expect(screen.getByText("invited@example.com")).toBeInTheDocument();
      expect(screen.getByText("disabled@example.com")).toBeInTheDocument();
    });
  });

  it("marks the chosen filter with aria-pressed and shows the counts", async () => {
    apiFetch.mockResolvedValue(USERS);
    renderFresh(<AdminPage />);

    await waitFor(() => expect(screen.getByText("active@example.com")).toBeInTheDocument());
    const all = screen.getByRole("button", { name: /^All/ });
    expect(all).toHaveAttribute("aria-pressed", "true");
    expect(all).toHaveTextContent("3");
    fireEvent.click(screen.getByRole("button", { name: /^Invited/ }));
    expect(screen.getByRole("button", { name: /^Invited/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("opens the user detail drawer when an active row's details button is clicked", async () => {
    apiFetch.mockResolvedValue(USERS);
    renderFresh(<AdminPage />);

    await waitFor(() => expect(screen.getByText("active@example.com")).toBeInTheDocument());
    fireEvent.click(screen.getAllByRole("button", { name: /user details/i })[0]);

    // UserDetailDrawer renders a "Remove user" heading once open for this user.
    await waitFor(() => expect(screen.getByText(/remove user/i)).toBeInTheDocument());
  });

  it("opens the user detail drawer for a disabled row too", async () => {
    apiFetch.mockResolvedValue(USERS);
    renderFresh(<AdminPage />);

    await waitFor(() => expect(screen.getByText("disabled@example.com")).toBeInTheDocument());
    fireEvent.click(screen.getAllByRole("button", { name: /user details/i })[1]);

    await waitFor(() => expect(screen.getByText(/remove user/i)).toBeInTheDocument());
  });

  it("keeps the status chip visible at phone width (no media query matches in jsdom)", async () => {
    apiFetch.mockResolvedValue(USERS);
    renderFresh(<AdminPage />);

    await waitFor(() => expect(screen.getByText("active@example.com")).toBeInTheDocument());
    for (const status of ["active", "invited", "disabled"]) {
      // The filter button is named "Active, 1"; the row pill is the exact word.
      expect(screen.getByText(status)).toBeVisible();
    }
    expect(screen.getByText("Connected")).toBeVisible();
  });

  it("shows an admin without a personal key as Server key, not Not connected", async () => {
    apiFetch.mockResolvedValue([{ ...USERS[0], role: "admin", claude_key_state: "none" }]);
    renderFresh(<AdminPage />);

    await waitFor(() => expect(screen.getByText("Server key")).toBeInTheDocument());
    expect(screen.queryByText("Not connected")).not.toBeInTheDocument();
  });

  it("shows each person's Claude state as a chip and the note, and nothing else about keys", async () => {
    apiFetch.mockResolvedValue(USERS);
    const { container } = renderFresh(<AdminPage />);

    await waitFor(() => expect(screen.getByText("active@example.com")).toBeInTheDocument());
    expect(screen.getByText("Claude")).toBeInTheDocument(); // column header
    expect(screen.getAllByText("Connected")).toHaveLength(1);
    expect(screen.getAllByText("Not connected")).toHaveLength(1); // the invited user
    expect(screen.getAllByText("Needs attention")).toHaveLength(1);
    expect(
      screen.getByText("You see only whether a key is connected, never the key and never its digits."),
    ).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/sk-ant|last four|…w{4}/i);
  });
});

describe("AdminPage on a wide screen", () => {
  beforeEach(() => {
    wide = true;
    apiFetch.mockReset();
    apiFetch.mockResolvedValue(USERS);
  });
  afterEach(() => {
    wide = false;
  });

  it("keeps a panel beside the list and fills it when a person's row is clicked", async () => {
    renderFresh(<AdminPage />);
    const email = await screen.findByText("active@example.com", { selector: "p" });
    expect(screen.getByText("Select a user to see their limits and access.")).toBeInTheDocument();

    fireEvent.click(email);

    expect(screen.queryByText("Select a user to see their limits and access.")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Monthly limits" })).toBeInTheDocument();
  });
});

describe("AdminPage with no room for the panel", () => {
  beforeEach(() => {
    apiFetch.mockReset();
    apiFetch.mockResolvedValue(USERS);
  });

  it("shows no side panel; a person's details open from their button", async () => {
    renderFresh(<AdminPage />);
    await screen.findByText("active@example.com", { selector: "p" });

    expect(screen.queryByText("Select a user to see their limits and access.")).not.toBeInTheDocument();
  });
});
