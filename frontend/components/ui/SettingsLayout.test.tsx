import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AccountColumns, FormWithSide } from "./SettingsLayout";

// jsdom's window is narrower than 1180px, so the wide rules are read from the stylesheet.
const wideRules = () =>
  [...document.querySelectorAll("style")]
    .map((s) => s.textContent)
    .join("")
    .replace(/\s/g, "")
    .split("@media")
    .filter((block) => block.startsWith("(min-width:1180px)"))
    .join("");

describe("AccountColumns", () => {
  it("keeps the phone's reading order and places the three parts in two columns when wide", () => {
    render(<AccountColumns profile={<p>profile</p>} main={<p>main</p>} rest={<p>rest</p>} />);

    const first = screen.getByText("profile");
    const middle = screen.getByText("main");
    expect(first.compareDocumentPosition(middle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(middle.compareDocumentPosition(screen.getByText("rest")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(wideRules()).toContain('grid-template-areas:"mainprofile""mainrest"');
    expect(wideRules()).toContain("grid-template-columns:minmax(0,1fr)380px");
  });
});

describe("FormWithSide", () => {
  it("shows the form, then the side parts", () => {
    render(<FormWithSide form={<p>form</p>} side={<p>side</p>} />);

    expect(screen.getByText("form").compareDocumentPosition(screen.getByText("side")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("keeps the side column in view when wide, scrolling in a short window", () => {
    render(<FormWithSide form={<p>form</p>} side={<p>side</p>} />);

    expect(wideRules()).toContain("position:sticky");
    expect(wideRules()).toContain("max-height:calc(100vh-48px)");
    expect(wideRules()).toContain("overflow-y:auto");
  });

  // A scrolling box clips what reaches past its edge: the cards need room for their shadows.
  it("leaves room for the card shadows inside the scrolling column", () => {
    render(<FormWithSide form={<p>form</p>} side={<p>side</p>} />);

    expect(wideRules()).toContain("margin-left:-16px");
    expect(wideRules()).toContain("padding-left:16px");
  });
});
