import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// Next's own React has <ViewTransition>; the react package the tests load does not yet.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  ViewTransition: (props: { children: React.ReactNode; enter: string; exit: string; default: string }) => (
    <div data-enter={props.enter} data-exit={props.exit} data-default={props.default}>
      {props.children}
    </div>
  ),
}));

import ShellTemplate from "./template";
import AdminTemplate from "./admin/template";
import DiscoverTemplate from "./discover/template";
import MoreTemplate from "./more/template";
import PortfolioTemplate from "./portfolio/template";
import TodayTemplate from "./today/template";

const css = readFileSync(path.resolve(__dirname, "../globals.css"), "utf8");

describe("ShellTemplate", () => {
  it("fades the page in and out, and leaves other updates alone", () => {
    render(<ShellTemplate>page body</ShellTemplate>);

    const boundary = screen.getByText("page body");
    expect(boundary).toHaveAttribute("data-enter", "page-in");
    expect(boundary).toHaveAttribute("data-exit", "page-out");
    expect(boundary).toHaveAttribute("data-default", "none");
  });

  // The shell's template is remounted only when the section changes; each section with subpages needs
  // its own for a move inside it.
  it.each([
    ["admin", AdminTemplate],
    ["discover", DiscoverTemplate],
    ["more", MoreTemplate],
    ["portfolio", PortfolioTemplate],
    ["today", TodayTemplate],
  ])("%s subpages use the same template", (_section, SectionTemplate) => {
    expect(SectionTemplate).toBe(ShellTemplate);
  });

  it("covers every section that has subpages", () => {
    const shell = path.resolve(__dirname);
    const nested = readdirSync(shell, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(shell, entry.name))
      .filter((dir) => readdirSync(dir, { withFileTypes: true }).some((entry) => entry.isDirectory()));

    expect(nested.filter((dir) => !existsSync(path.join(dir, "template.tsx")))).toEqual([]);
  });

  it("styles both classes and switches the motion off for people who ask for less", () => {
    expect(css).toContain("::view-transition-new(.page-in)");
    expect(css).toContain("::view-transition-old(.page-out)");
    expect(css).toMatch(/prefers-reduced-motion: reduce\)[^@]*::view-transition-group\(\*\)/);
  });

  // Fading both at once showed the two pages' text on top of each other.
  it("removes the old page at once and never fades the new one in from blank", () => {
    expect(css).toMatch(/::view-transition-old\(\.page-out\) \{\s*display: none;\s*\}/);
    expect(css).toMatch(/@keyframes page-fade \{\s*from \{\s*opacity: 0\.4;/);
  });

  it("keeps the tab bar on top and still, and ends with the page fade", () => {
    expect(css).toMatch(/::view-transition-group\(tab-bar\) \{[^}]*z-index/);
    expect(css).toMatch(/::view-transition-old\(tab-bar\) \{[^}]*display: none/);
    expect(css).toMatch(/::view-transition-old\(root\) \{[^}]*animation-duration: 150ms/);
  });
});
