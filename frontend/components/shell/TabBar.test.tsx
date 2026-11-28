import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";

let pathname = "/today";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

import { TabBar } from "./TabBar";

describe("TabBar", () => {
  it("renders the five phone tabs regardless of role, Discover between Today and Portfolio", () => {
    render(<TabBar role="user" />);
    const labels = screen.getAllByRole("link").map((l) => l.textContent);
    expect(labels).toEqual(["Today", "Discover", "Portfolio", "Chat", "More"]);
    expect(screen.getByRole("link", { name: /discover/i })).toHaveAttribute("href", "/discover");
    expect(screen.getByRole("link", { name: /today/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /portfolio/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /chat/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /more/i })).toBeInTheDocument();
  });

  it("does not show the Admin tab for a non-admin role", () => {
    render(<TabBar role="user" />);
    expect(screen.queryByRole("link", { name: /admin/i })).not.toBeInTheDocument();
  });

  it("shows the Admin tab for an admin role", () => {
    render(<TabBar role="admin" />);
    expect(screen.getByRole("link", { name: /admin/i })).toBeInTheDocument();
  });

  // Its own layer during a page change, so the fading page is not painted over it.
  it("is named for the page transition", () => {
    render(<TabBar role="user" />);
    const bar = screen.getByRole("navigation", { name: "Main" });
    expect(getComputedStyle(bar).getPropertyValue("view-transition-name")).toBe("tab-bar");
  });

  // The phone bar has no Plan slot: Portfolio stays lit on the plan views.
  it("keeps Portfolio lit on the plan views", () => {
    pathname = "/portfolio/plan";
    render(<TabBar role="user" />);
    expect(screen.getByRole("link", { name: /portfolio/i })).toHaveAttribute("aria-current", "page");
    pathname = "/today";
  });

  describe("--tabbar-h", () => {
    afterEach(() => vi.unstubAllGlobals());

    // Screens that pin something just above the tab bar (the chat composer) read this instead of
    // guessing the bar's height.
    it("publishes its measured height and follows resizes", () => {
      let notify: () => void = () => {};
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(cb: () => void) {
            notify = cb;
          }
          observe() {}
          disconnect() {}
        },
      );
      let height = 64;
      const spy = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(() => height);

      const { unmount } = render(<TabBar role="user" />);
      expect(document.documentElement.style.getPropertyValue("--tabbar-h")).toBe("64px");

      height = 72;
      notify();
      expect(document.documentElement.style.getPropertyValue("--tabbar-h")).toBe("72px");

      unmount();
      expect(document.documentElement.style.getPropertyValue("--tabbar-h")).toBe("");
      spy.mockRestore();
    });
  });
});
