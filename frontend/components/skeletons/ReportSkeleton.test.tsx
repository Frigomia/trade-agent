import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { HoldingsReportSkeleton } from "./ReportSkeleton";

describe("HoldingsReportSkeleton", () => {
  // Two half-width shapes and the gap between them are wider than the row unless they may shrink.
  it("lets the two decision shapes share a phone row without overflowing it", () => {
    render(<HoldingsReportSkeleton />);

    const bones = [...screen.getByRole("status", { name: "Loading" }).querySelectorAll("[data-bone]")];
    // The two button shapes are the only ones 2.75rem high.
    const buttons = bones.filter((bone) => getComputedStyle(bone).height === "44px");
    expect(buttons.map((bone) => getComputedStyle(bone).flexShrink)).toEqual(["1", "1"]);
  });
});
