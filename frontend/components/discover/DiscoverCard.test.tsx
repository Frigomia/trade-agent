import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { DiscoverItem } from "@/lib/api/discover-types";
import { DiscoverCard } from "./DiscoverCard";

vi.mock("./ResearchAction", () => ({ ResearchAction: () => <button>Analyze · 1 monthly run</button> }));

const NOW = Date.parse("2026-10-22T09:00:00Z");

const item = (over: Partial<DiscoverItem> = {}): DiscoverItem => ({
  ticker: "HLDN",
  asset_type: "STOCK",
  name: "Halden Systems",
  exchange: "NASDAQ",
  currency: "USD",
  source: "today",
  added_at: "2026-10-20T08:00:00",
  note: null,
  target_weight: null,
  target_price_low: null,
  target_price_high: null,
  price: 184.2,
  change_pct: 2.1,
  price_as_of: "2026-10-21",
  stale: false,
  status: "analyzed",
  insight: "Recurring software revenue and widening margins.",
  report_id: 42,
  owned: false,
  ...over,
});

const show = (over: Partial<DiscoverItem> = {}) => {
  const onRemove = vi.fn();
  const onEdit = vi.fn();
  render(
    <ul>
      <DiscoverCard item={item(over)} now={NOW} onRemove={onRemove} onEdit={onEdit} />
    </ul>,
  );
  return { onRemove, onEdit };
};

describe("DiscoverCard", () => {
  it("shows an analyzed company: name opening its report, status in words, the reading, price and change", () => {
    show();

    const card = screen.getByRole("listitem");
    expect(screen.getByRole("link", { name: "Open the investment report for Halden Systems" })).toHaveAttribute("href", "/today/42?view=idea");
    expect(card).toHaveTextContent("AI analyzed");
    expect(card).toHaveTextContent("Recurring software revenue and widening margins.");
    expect(card).toHaveTextContent("HLDN · NASDAQ · USD");
    expect(card).toHaveTextContent("USD 184.20");
    expect(card).toHaveTextContent("+2.1%");
    expect(card).toHaveTextContent("As of 2026-10-21");
    expect(card).toHaveTextContent("Added 2 days ago · saved from Today");
    expect(screen.getByRole("link", { name: "View the report for Halden Systems" })).toHaveAttribute("href", "/today/42?view=idea");
  });

  it("shows a company no scan has researched without a report link, a reading or a View button", () => {
    show({ status: "none", insight: null, report_id: null });

    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("Not analyzed");
    expect(screen.getByRole("link", { name: "Open the company overview for Halden Systems" })).toHaveAttribute("href", "/discover/company/HLDN");
    expect(screen.queryByRole("link", { name: "View the report for Halden Systems" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Recurring software/)).not.toBeInTheDocument();
  });

  it("renders the reading as plain text, never as markup", () => {
    show({ insight: "<b>Bold</b> <img src=x onerror=alert(1)>" });

    expect(screen.getByText("<b>Bold</b> <img src=x onerror=alert(1)>")).toBeInTheDocument();
    expect(document.querySelector("img")).toBeNull();
  });

  it("says a price is unavailable, and how to proceed, instead of a made-up zero", () => {
    show({ price: null, change_pct: null, price_as_of: null, stale: true });

    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("Price unavailable");
    expect(card).toHaveTextContent("We could not get a quote. Try again later.");
    expect(card).not.toHaveTextContent("0.00");
  });

  it("flags a stale quote with its date", () => {
    show({ stale: true });

    expect(screen.getByText("Stale quote · 2026-10-21")).toBeInTheDocument();
  });

  it("shows a price with no change when only one close exists", () => {
    show({ change_pct: null });

    expect(screen.getByRole("listitem")).toHaveTextContent("USD 184.20");
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
  });

  it("falls back to the ticker for a company with no name yet, and to Added earlier with no date", () => {
    show({ name: null, exchange: null, currency: null, added_at: null, source: "manual" });

    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("HLDN");
    expect(card).toHaveTextContent("Added earlier · by you");
    expect(screen.getByRole("link", { name: "Open the investment report for HLDN" })).toBeInTheDocument();
  });

  it("removes from the list only, named for the company", () => {
    const { onRemove } = show();

    fireEvent.click(screen.getByRole("button", { name: "Remove Halden Systems from Discover" }));

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("says the status in words, with a shape, not by colour alone", () => {
    show({ status: "none", insight: null, report_id: null });

    expect(screen.getByText("Not analyzed").parentElement!.querySelector("svg")).not.toBeNull();
  });

  it("colours only the price move: a fall is red and the status pill is not", () => {
    show({ change_pct: -1.4 });

    expect(screen.getByText("-1.4%")).toHaveStyle({ color: "var(--down)" });
    expect(screen.getByText("AI analyzed")).not.toHaveStyle({ color: "var(--down)" });
    expect(screen.getByText("AI analyzed")).not.toHaveStyle({ color: "var(--up)" });
  });
});

describe("DiscoverCard decision chip", () => {
  it("shows Approved, Dismissed and Withdrawn chips with a shape and a word", () => {
    for (const [report_status, word] of [["APPROVED", "Approved"], ["REJECTED", "Dismissed"], ["SUPERSEDED", "Withdrawn"]] as const) {
      const { unmount } = render(<ul><DiscoverCard item={item({ report_status })} now={NOW} onRemove={vi.fn()} onEdit={vi.fn()} /></ul>);
      const chip = screen.getByText(word);
      expect(chip.querySelector("svg")).not.toBeNull();
      expect(screen.getByRole("listitem")).not.toHaveTextContent("AI analyzed");
      unmount();
    }
  });

  it("the first button says View decision for approved and dismissed", () => {
    for (const report_status of ["APPROVED", "REJECTED"] as const) {
      const { unmount } = render(<ul><DiscoverCard item={item({ report_status })} now={NOW} onRemove={vi.fn()} onEdit={vi.fn()} /></ul>);
      const link = screen.getByRole("link", { name: "View the decision for Halden Systems" });
      expect(link).toHaveTextContent("View decision");
      expect(link).toHaveAttribute("href", "/today/42?view=idea");
      unmount();
    }
  });

  it("a withdrawn card replaces the old reading with the scan sentence", () => {
    show({ report_status: "SUPERSEDED" });

    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("The latest scan no longer found this compelling.");
    expect(card).not.toHaveTextContent("Recurring software revenue");
    expect(screen.getByRole("link", { name: "View the report for Halden Systems" })).toHaveTextContent(/^View$/);
  });

  it("a pending card keeps AI analyzed and View", () => {
    show({ report_status: "PENDING" });

    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("AI analyzed");
    expect(card).toHaveTextContent("Recurring software revenue and widening margins.");
    expect(screen.getByRole("link", { name: "View the report for Halden Systems" })).toHaveTextContent(/^View$/);
  });

  it("a card without report_status behaves as before", () => {
    show({ report_status: null });

    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent("AI analyzed");
    expect(card).not.toHaveTextContent(/Approved|Dismissed|Withdrawn/);
    expect(screen.getByRole("link", { name: "View the report for Halden Systems" })).toBeInTheDocument();
  });
});

describe("DiscoverCard targets", () => {
  it("says the saved weight target and price range in words, in the card's currency", () => {
    show({ target_weight: 0.05, target_price_low: 90, target_price_high: 110.5 });

    expect(screen.getByRole("listitem")).toHaveTextContent("Target 5% · Range USD 90.00 to 110.50");
  });

  it("shows nothing about targets when none is set, and leaves the weight out for an owned company", () => {
    const { unmount } = render(<ul><DiscoverCard item={item()} now={NOW} onRemove={vi.fn()} onEdit={vi.fn()} /></ul>);
    expect(screen.getByRole("listitem")).not.toHaveTextContent(/Target|Range/);
    unmount();

    show({ owned: true, target_weight: 0.3, target_price_low: 90, target_price_high: 110 });
    expect(screen.getByRole("listitem")).toHaveTextContent("Range USD 90.00 to 110.00");
    expect(screen.getByRole("listitem")).not.toHaveTextContent("Target");
  });

  it("opens the editor from an Edit button named for the company", () => {
    const { onEdit } = show();

    fireEvent.click(screen.getByRole("button", { name: "Edit target for Halden Systems" }));

    expect(onEdit).toHaveBeenCalledTimes(1);
  });
});

describe("DiscoverCard phone layout", () => {
  it("puts where it is listed and when it was added on one line, with the reading under it", () => {
    show();

    const card = screen.getByRole("listitem");
    const meta = within(card).getByText(/^HLDN · NASDAQ · USD · Added 2 days ago · saved from Today$/);
    const reading = within(card).getByText("Recurring software revenue and widening margins.");
    expect(meta.compareDocumentPosition(reading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("offers explicit research for a company without a report, and View for a researched company", () => {
    const { unmount } = render(<ul><DiscoverCard item={item({ status: "none", insight: null, report_id: null })} now={NOW} onRemove={vi.fn()} onEdit={vi.fn()} /></ul>);
    expect(screen.getByRole("button", { name: /Analyze/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /View the report/ })).not.toBeInTheDocument();
    unmount();

    show();
    expect(screen.getByRole("link", { name: "View the report for Halden Systems" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit target for Halden Systems" })).not.toHaveTextContent("Edit target"); // a square icon
  });

  it("names the run cost on the explicit research action", () => {
    show({ status: "none", insight: null, report_id: null });

    expect(screen.getByRole("button", { name: /Analyze/ })).toHaveTextContent("1 monthly run");
  });
});
