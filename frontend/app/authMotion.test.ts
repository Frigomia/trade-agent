import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const css = readFileSync(path.resolve(__dirname, "globals.css"), "utf8");

describe("sign-in arrival", () => {
  const start = css.indexOf("/* Signed-out screens arrive");
  const block = css.slice(start);

  it("moves only for people who have not asked for less motion", () => {
    expect(start).toBeGreaterThan(-1);
    expect(block).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*\[data-auth-enter="ring"\] \{/);
  });

  it("draws each ring once round, then leaves it whole", () => {
    expect(block).toMatch(/\[data-auth-enter="ring"\] \{\s*stroke-dasharray: 1;\s*animation: 1600ms var\(--auth-out\) both auth-ring;/);
    expect(block).toMatch(/@keyframes auth-ring \{\s*from \{\s*stroke-dashoffset: 1;\s*\}\s*to \{\s*stroke-dashoffset: 0;/);
  });

  it("lifts the left column in sequence and tucks the strip out last", () => {
    expect(block).toMatch(/\[data-auth-enter="lift"\] \{\s*animation: 700ms var\(--auth-out\) var\(--auth-delay, 0ms\) both auth-lift;/);
    expect(block).toMatch(/\[data-auth-enter="tuck"\] \{\s*animation: 650ms var\(--auth-out\) 520ms both auth-tuck;/);
  });

  it("only fades the left column for people who asked for less motion", () => {
    expect(block).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\[data-auth-enter="lift"\],\s*\[data-auth-enter="tuck"\] \{\s*animation: 300ms ease-out both auth-fade;/,
    );
  });
});
