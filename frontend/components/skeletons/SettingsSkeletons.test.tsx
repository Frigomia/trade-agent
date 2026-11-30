import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { AccountSkeleton } from "./AccountSkeleton";
import { PreferencesSkeleton } from "./PreferencesSkeleton";

const rows = (c: HTMLElement) => c.querySelectorAll("[data-sheet-row]");

describe("settings skeletons", () => {
  it("shows the account as the same sheet of rows the page loads into", () => {
    const { container } = render(<AccountSkeleton />);

    // Profile, usage, Claude, Telegram, links, password (phone), password (computer), data.
    expect(rows(container)).toHaveLength(8);
    expect(container.querySelectorAll('[data-shape="account"] [data-bone]').length).toBeGreaterThan(10);
  });

  it("shows the preferences as six rows, as the form has them", () => {
    const { container } = render(<PreferencesSkeleton />);

    expect(rows(container)).toHaveLength(6);
  });

  // A grey block inside a paragraph or a heading is invalid HTML, and React reports it.
  it.each([AccountSkeleton, PreferencesSkeleton])("puts no block inside a paragraph or a heading", (Skeleton) => {
    const { container } = render(<Skeleton />);

    expect(container.querySelector("p div, h2 div, h2")).toBeNull();
  });
});
