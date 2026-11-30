import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SettingsCard } from "./SettingsCard";

describe("SettingsCard", () => {
  it("heads one section with its name, explanation and state, above the controls", () => {
    render(
      <SettingsCard title="Notes" hint="Anything to keep in mind." aside={<span>Saved</span>}>
        <input aria-label="notes" />
      </SettingsCard>,
    );

    const card = screen.getByRole("heading", { level: 2, name: "Notes" }).closest("[data-settings-card]")!;
    expect(card).toContainElement(screen.getByText("Anything to keep in mind."));
    expect(card).toContainElement(screen.getByText("Saved"));
    expect(card).toContainElement(screen.getByRole("textbox", { name: "notes" }));
  });

  it("lets the heading take focus when asked", () => {
    render(
      <SettingsCard title="Telegram" titleProps={{ tabIndex: -1, "data-focus": "" }}>
        body
      </SettingsCard>,
    );

    expect(screen.getByRole("heading", { name: "Telegram" })).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("heading", { name: "Telegram" })).toHaveAttribute("data-focus", "");
  });

  it("puts no grey placeholder inside a heading or a paragraph", () => {
    const { container } = render(
      <SettingsCard title={<div>bone</div>} hint={<div>bone</div>}>
        body
      </SettingsCard>,
    );

    expect(container.querySelector("h2, p div")).toBeNull();
  });

  it("has no head when it has no name", () => {
    const { container } = render(<SettingsCard>links</SettingsCard>);

    expect(container.querySelector("h2")).toBeNull();
    expect(container.querySelector("[data-settings-card]")).toHaveTextContent("links");
  });
});
