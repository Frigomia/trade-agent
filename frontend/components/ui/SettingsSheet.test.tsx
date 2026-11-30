import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Sheet, SheetRow } from "./SettingsSheet";

describe("SettingsSheet", () => {
  it("names each row with a heading and its explanation, beside the controls", () => {
    render(
      <Sheet>
        <SheetRow title="Notes" hint="Anything to keep in mind.">
          <input aria-label="notes" />
        </SheetRow>
      </Sheet>,
    );

    const row = screen.getByRole("heading", { level: 2, name: "Notes" }).closest("[data-sheet-row]")!;
    expect(row).toContainElement(screen.getByText("Anything to keep in mind."));
    expect(row).toContainElement(screen.getByRole("textbox", { name: "notes" }));
  });

  it("lets the heading take focus when asked", () => {
    render(
      <SheetRow title="Telegram" titleProps={{ tabIndex: -1, "data-focus": "" }}>
        body
      </SheetRow>,
    );

    expect(screen.getByRole("heading", { name: "Telegram" })).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("heading", { name: "Telegram" })).toHaveAttribute("data-focus", "");
  });

  it("stacks the name over the controls until there is room for both", () => {
    const { container } = render(<SheetRow title="Notes">body</SheetRow>);

    expect(getComputedStyle(container.querySelector("[data-sheet-row]")!).gridTemplateColumns).toBe("minmax(0,1fr)");
  });
});
