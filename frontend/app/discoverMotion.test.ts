import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { EXIT_MS } from "@/lib/useDiscoverList";

const css = readFileSync(path.resolve(__dirname, "globals.css"), "utf8");

describe("Discover card motion", () => {
  it("animates both directions and stops the movement for people who ask for less", () => {
    expect(css).toMatch(/\[data-motion="arriving"\] \{[^}]*card-in/);
    expect(css).toMatch(/\[data-motion="leaving"\] \{[^}]*card-out/);
    const reduced = css.slice(css.indexOf("/* Discover cards, less motion"));
    expect(reduced).toMatch(/prefers-reduced-motion: reduce/);
    expect(reduced).toMatch(/\[data-motion="arriving"\] \{\s*animation: none;/);
    expect(reduced).toMatch(/\[data-motion="leaving"\] \{[^}]*card-fade/);
  });
});

describe("Discover card exit timing", () => {
  // The card is taken away by a timer that starts before the animation does: it needs slack.
  it("keeps the card long enough for its exit to finish", () => {
    const lengths = [...css.matchAll(/(\d+)ms [a-z-]+ forwards card-(?:out|fade)/g)].map((m) => Number(m[1]));
    expect(lengths).toHaveLength(2);
    for (const length of lengths) expect(EXIT_MS - length).toBeGreaterThanOrEqual(100);
  });
});
