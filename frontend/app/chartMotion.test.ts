import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const css = readFileSync(path.resolve(__dirname, "globals.css"), "utf8");

describe("chart draw-in", () => {
  const start = css.indexOf("/* Charts draw in");
  const block = css.slice(start);

  it("only moves for people who have not asked for less motion", () => {
    expect(start).toBeGreaterThan(-1);
    expect(block).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*\[data-draw\] \{/);
  });

  it("reveals the series and then the end dot, leaving nothing clipped afterwards", () => {
    expect(block).toMatch(/\[data-draw\] \{\s*animation: 600ms ease-out chart-draw;/);
    expect(block).toMatch(/\[data-draw-end\] \{\s*animation: 150ms ease-out 600ms backwards chart-dot;/);
    expect(block).not.toMatch(/forwards|both/);
  });

  it("sweeps the donut round with the same timing", () => {
    expect(block).toMatch(/\[data-sweep\] \{\s*animation: 600ms ease-out chart-sweep;/);
    expect(block).toMatch(/@keyframes chart-sweep \{\s*from \{\s*stroke-dashoffset: 1;/);
  });

  // Animating to `none` does not interpolate, so both ends of the clip are spelled out.
  it("names both ends of the clip", () => {
    expect(block).toMatch(/@keyframes chart-draw \{\s*from \{\s*clip-path: inset\(-10% 100% -10% -5%\) fill-box;/);
    expect(block).toMatch(/to \{\s*clip-path: inset\(-10% -5% -10% -5%\) fill-box;/);
  });
});
