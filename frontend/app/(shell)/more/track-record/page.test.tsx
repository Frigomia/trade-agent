import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { RecommendationOut } from "@/lib/api/recommendation-types";

const apiFetch = vi.fn();
vi.mock("@/lib/api/client", () => ({
  apiFetch: (...args: unknown[]) => apiFetch(...args),
}));

// Only the wide query matches when a test says so; each test starts narrow.
let wide = false;
vi.mock("@mui/material", async (orig) => ({
  ...(await orig<typeof import("@mui/material")>()),
  useMediaQuery: (query: unknown) => wide && query === "(min-width: 1180px)",
}));

import TrackRecordPage from "./page";

function renderFresh() {
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <TrackRecordPage />
    </SWRConfig>,
  );
}

function rec(id: number, action: RecommendationOut["action"], ret: number | null, evaluated = true): RecommendationOut {
  return {
    id, user_id: "u1", created_at: `2026-08-0${id}T00:00:00`, ticker: `T${id}`, asset_type: "STOCK",
    action, reasoning: [], ai_analysis: null, suggested_position_pct: null, status: "APPROVED",
    reviewed_at: null, fundamental_score: null, technical_signal: null, price_at_recommendation: 100,
    current_price: null, price_change_pct: null, outcome_forward_return_pct: ret,
    outcome_evaluated_at: evaluated ? "2026-08-25T00:00:00" : null,
  };
}

describe("TrackRecordPage", () => {
  // A block body: a returned mock would be run by Vitest as the teardown.
  beforeEach(() => {
    apiFetch.mockReset();
  });

  it("shows the private note beside a dismissed decision", async () => {
    apiFetch.mockImplementation(async (path: string) => path === "/analysis/recommendations"
      ? [{ ...rec(1, "BUY", 0.05), status: "REJECTED", dismissal_reason: "Too much tech" }]
      : { evaluated: 0, remaining: 0 });
    renderFresh();
    expect(await screen.findByText("Your note: Too much tech")).toBeInTheDocument();
    expect(screen.getByText(/Dismissed/)).toBeInTheDocument();
  });

  it("shows the summary, a small-sample label and each scored row with a word and sign", async () => {
    apiFetch.mockImplementation(async (path: string) => {
      if (path === "/analysis/recommendations") return [rec(1, "BUY", 0.05), rec(2, "SELL", 0.03), rec(3, "HOLD", 0.01)];
      return { evaluated: 0, remaining: 0 };
    });
    renderFresh();
    expect(await screen.findByText(/calls moved the way the action implied/i)).toBeInTheDocument();
    expect(screen.getByText(/of 2/)).toBeInTheDocument();
    expect(screen.getByText(/small sample, not a forecast/i)).toBeInTheDocument();
    expect(screen.getByText("+5.0%")).toBeInTheDocument();
    expect(screen.getByText("+3.0%")).toBeInTheDocument();
    expect(screen.getByText(/matched/i)).toBeInTheDocument();
    expect(screen.getByText(/missed/i)).toBeInTheDocument();
    expect(screen.getByText(/not scored/i)).toBeInTheDocument();
  });

  it("gives each group a named bar and each verdict an icon beside its word", async () => {
    apiFetch.mockImplementation(async (path: string) => {
      if (path === "/analysis/recommendations") return [rec(1, "BUY", 0.05), rec(2, "SELL", 0.03), rec(3, "HOLD", 0.01)];
      return { evaluated: 0, remaining: 0 };
    });
    renderFresh();
    const bars = await screen.findAllByRole("progressbar");
    expect(bars).toHaveLength(1);
    expect(bars[0]).toHaveAccessibleName("Holdings calls matched");
    expect(bars[0]).toHaveAttribute("aria-valuenow", "50");
    expect(bars[0]).toHaveAttribute("aria-valuetext", "1 of 2");
    // the verdict word is never alone: an aria-hidden icon sits in the same element
    expect(screen.getByText("Matched").querySelector("svg")).not.toBeNull();
    expect(screen.getByText("Missed").querySelector("svg")).not.toBeNull();
    expect(screen.getByText("Not scored").querySelector("svg")).not.toBeNull();
  });

  it("labels holdings calls and discovery ideas, counts each, and keeps a replaced idea", async () => {
    apiFetch.mockImplementation(async (path: string) => {
      if (path === "/analysis/recommendations")
        return [
          rec(1, "BUY", 0.05),
          { ...rec(2, "BUY", -0.02), source: "discovery" },
          { ...rec(3, "BUY", 0.04), source: "discovery", status: "SUPERSEDED" },
          { ...rec(4, "BUY", 0.09), source: "manual", status: "SUPERSEDED" },
        ];
      return { evaluated: 0, remaining: 0 };
    });
    renderFresh();

    const holdings = await screen.findByRole("region", { name: "Holdings calls" });
    expect(holdings).toHaveTextContent("1 call, 1 scored");
    expect(holdings).toHaveTextContent("1 of 1");
    const discovery = screen.getByRole("region", { name: "Discovery ideas" });
    expect(discovery).toHaveTextContent("2 calls, 2 scored");
    expect(discovery).toHaveTextContent("1 of 2");
    expect(screen.getByText(/2026-08-02 · Discovery idea · Approved/)).toBeInTheDocument();
    expect(screen.getByText(/2026-08-03 · Discovery idea · Replaced or withdrawn/)).toBeInTheDocument();
    expect(screen.getByText(/2026-08-01 · Holdings call · Approved/)).toBeInTheDocument();
    expect(screen.queryByText("T4")).not.toBeInTheDocument(); // a replaced holdings call was never decided
  });

  it("says what the percentage measures", async () => {
    apiFetch.mockImplementation(async (path: string) => {
      if (path === "/analysis/recommendations") return [rec(1, "BUY", 0.05)];
      return { evaluated: 0, remaining: 0 };
    });
    renderFresh();

    expect(await screen.findByText(/price change over 20 trading days from the call's day.*no benchmark, no dividends/i)).toBeInTheDocument();
  });

  it("names a kind with calls but none scored yet, without a 0 of 0", async () => {
    apiFetch.mockImplementation(async (path: string) => {
      if (path === "/analysis/recommendations") return [rec(1, "BUY", 0.05), { ...rec(2, "HOLD", 0.01), source: "discovery" }];
      return { evaluated: 0, remaining: 0 };
    });
    renderFresh();

    const discovery = await screen.findByRole("region", { name: "Discovery ideas" });
    expect(discovery).toHaveTextContent("1 call, 0 scored");
    expect(discovery).toHaveTextContent("None scored yet");
    expect(discovery).not.toHaveTextContent("0 of 0");
  });

  it("shows an empty state instead of 0 of 0 when no call has been evaluated yet", async () => {
    apiFetch.mockImplementation(async (path: string) =>
      path === "/analysis/recommendations" ? [rec(1, "BUY", null, false)] : { evaluated: 0, remaining: 0 },
    );
    renderFresh();
    expect(await screen.findByText(/no scored calls yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/0 of 0/)).not.toBeInTheDocument();
  });

  it("still shows the source summary and the rows when every evaluated call is unscored", async () => {
    apiFetch.mockImplementation(async (path: string) => {
      if (path === "/analysis/recommendations")
        return [{ ...rec(1, "BUY", null), source: "discovery" }, rec(2, "HOLD", 0.02)]; // no history; a HOLD
      return { evaluated: 0, remaining: 0 };
    });
    renderFresh();

    const discovery = await screen.findByRole("region", { name: "Discovery ideas" });
    expect(discovery).toHaveTextContent("1 call, 0 scored");
    expect(discovery).toHaveTextContent("None scored yet");
    expect(screen.getByRole("region", { name: "Holdings calls" })).toHaveTextContent("None scored yet");
    expect(screen.queryByText(/each percentage below/i)).not.toBeInTheDocument(); // nothing measured to describe
    expect(screen.getByText(/hold and watch aren.t scored/i)).toBeInTheDocument();
    expect(screen.getByText("T1")).toBeInTheDocument();
    expect(screen.queryByText(/^Measured from the first close/)).not.toBeInTheDocument(); // nothing was measured
    expect(screen.queryByText(/no scored calls yet/i)).not.toBeInTheDocument();
  });

  it("says each return is measured from the snapshot's close, which can precede the call", async () => {
    const idea = { snapshot: { price_as_of: "2026-07-31T00:00:00Z" } } as RecommendationOut["idea"];
    apiFetch.mockImplementation(async (path: string) => {
      if (path === "/analysis/recommendations")
        return [{ ...rec(3, "BUY", 0.05), source: "discovery", idea }, rec(2, "BUY", 0.02)];
      return { evaluated: 0, remaining: 0 };
    });
    renderFresh();

    // the idea was issued on 2026-08-03 from Friday 2026-07-31's close; a holdings call from its own day
    expect(await screen.findByText(/2026-08-03 · Discovery idea/)).toBeInTheDocument();
    expect(screen.getByText("Measured from the first close on or after 2026-07-31")).toBeInTheDocument();
    expect(screen.getAllByText(/^Measured from the first close/)).toHaveLength(1); // the holdings call says nothing extra
  });

  it("explains the 20-day rule and points to today's recommendations when nothing is scored", async () => {
    apiFetch.mockImplementation(async (path: string) =>
      path === "/analysis/recommendations" ? [] : { evaluated: 0, remaining: 0 },
    );
    renderFresh();

    expect(await screen.findByText(/no scored calls yet/i)).toBeInTheDocument();
    expect(screen.getByText("20")).toBeInTheDocument();
    expect(screen.getByText("trading days")).toBeInTheDocument();
    expect(screen.getByText(/20 trading days after it is made/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /see today.s recommendations/i })).toHaveAttribute("href", "/today");
    expect(screen.getByText(/hold and watch aren.t scored/i)).toBeInTheDocument();
  });

  it("asks the backend to evaluate due outcomes once, and refetches after", async () => {
    apiFetch.mockImplementation(async (path: string) =>
      path === "/analysis/recommendations" ? [] : { evaluated: 2, remaining: 0 },
    );
    renderFresh();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("/memory/evaluate-outcomes", { method: "POST" }),
    );
    const evaluateCalls = apiFetch.mock.calls.filter((c) => c[0] === "/memory/evaluate-outcomes");
    expect(evaluateCalls).toHaveLength(1);
    await waitFor(() =>
      expect(apiFetch.mock.calls.filter((c) => c[0] === "/analysis/recommendations").length).toBeGreaterThan(1),
    );
  });

  it("still shows the list when evaluate-outcomes fails", async () => {
    apiFetch.mockImplementation(async (path: string) => {
      if (path === "/memory/evaluate-outcomes") throw new Error("upstream down");
      return [rec(1, "BUY", 0.05)];
    });
    renderFresh();
    expect(await screen.findByText(/calls moved the way the action implied/i)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an error when the list cannot load", async () => {
    apiFetch.mockImplementation(async (path: string) => {
      if (path === "/analysis/recommendations") throw new Error("boom");
      return { evaluated: 0, remaining: 0 };
    });
    renderFresh();
    expect(await screen.findByText(/could not load your track record/i)).toBeInTheDocument();
  });
  it("loads with a skeleton of the page", () => {
    apiFetch.mockImplementation(() => new Promise(() => {}));
    renderFresh();

    expect(screen.getByRole("heading", { level: 1, name: "Track record" })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Loading" }).querySelector('[data-shape="track-record"]')).not.toBeNull();
  });

  it("drops the skeleton when the read fails", async () => {
    apiFetch.mockImplementation(async () => { throw new Error("down"); });
    renderFresh();

    expect(await screen.findByText("Could not load your track record.")).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Loading" })).not.toBeInTheDocument();
  });
});

describe("TrackRecordPage on a wide screen", () => {
  beforeEach(() => {
    wide = true;
    apiFetch.mockReset();
  });
  afterEach(() => {
    wide = false;
  });

  it("lists the calls as a table with a column for each fact, notes under the company", async () => {
    apiFetch.mockImplementation(async (path: string) => path === "/analysis/recommendations"
      ? [{ ...rec(1, "BUY", 0.05), status: "REJECTED", dismissal_reason: "Too much tech" }, rec(2, "SELL", 0.03)]
      : { evaluated: 0, remaining: 0 });
    renderFresh();

    const table = await screen.findByRole("table", { name: "Calls" });
    expect(within(table).getAllByRole("columnheader").map((c) => c.textContent)).toEqual(
      ["Company", "Call", "Day", "Source", "Your decision", "20 days later", "Outcome"],
    );
    const row = within(table).getByRole("row", { name: /T1/ });
    expect(row).toHaveTextContent("Your note: Too much tech");
    expect(row).toHaveTextContent("2026-08-01");
    expect(row).toHaveTextContent("Holdings call");
    expect(row).toHaveTextContent("Dismissed");
    expect(row).toHaveTextContent("+5.0%");
    expect(row).toHaveTextContent("Matched");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});

describe("TrackRecordPage with no room for the table", () => {
  beforeEach(() => {
    apiFetch.mockReset();
  });

  it("keeps the rows", async () => {
    apiFetch.mockImplementation(async (path: string) => path === "/analysis/recommendations" ? [rec(1, "BUY", 0.05)] : { evaluated: 0, remaining: 0 });
    renderFresh();

    expect(await screen.findByRole("list")).toHaveTextContent("T1");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
