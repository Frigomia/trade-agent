import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { HistoryRange, PriceHistory } from "@/lib/api/discovery-types";
import { PriceChart } from "./PriceChart";
import { testHistory } from "./testData";

const series = (c: HTMLElement) => c.querySelector("[data-draw]")!;
const view = (history: PriceHistory, range: HistoryRange = history.range) => (
  <PriceChart history={history} range={range} onRange={() => {}} />
);

describe("PriceChart draw-in", () => {
  it("draws the line and fill together, with the dot after them and the axes still", () => {
    const { container } = render(view(testHistory()));

    expect(series(container).querySelectorAll("path")).toHaveLength(2);
    expect(series(container).querySelector("line, text, circle")).toBeNull();
    expect(container.querySelector("circle[data-draw-end]")).not.toBeNull();
  });

  it("does not redraw while a point is being read", () => {
    const { container } = render(view(testHistory()));
    const before = series(container);
    expect(before).not.toBeNull();

    fireEvent.keyDown(screen.getByRole("img", { name: /price chart/i }), { key: "ArrowLeft" });

    expect(series(container)).toBe(before);
  });

  it("redraws when new data arrives, not when a range is only picked", () => {
    const year = testHistory();
    const { container, rerender } = render(view(year));
    const before = series(container);

    rerender(view(year, "1m"));
    expect(series(container)).toBe(before);

    rerender(view(testHistory(10, { range: "1m" })));
    expect(series(container)).not.toBe(before);
  });

  it("describes the data drawn while the picked range is still loading", () => {
    render(view(testHistory(), "1m"));

    expect(screen.getByText(/One year shown, 30 days/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1M" })).toHaveAttribute("aria-pressed", "true");
  });
});
