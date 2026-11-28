import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Bone, Loading, Placeholder } from "./Placeholder";

describe("Placeholder", () => {
  it("announces loading once and draws one hidden block per height", () => {
    render(<Placeholder heights={["14rem", { xs: "8rem", md: "6rem" }]} />);

    const status = screen.getByRole("status", { name: "Loading" });
    expect(status).toHaveTextContent("Loading…");
    const blocks = status.querySelectorAll("[data-bone]");
    expect(blocks).toHaveLength(2);
    expect(getComputedStyle(blocks[0]).height).toBe("224px"); // 14rem at the 16px root
  });

  it("wraps a page's skeleton in one loading status and hides the bones from screen readers", () => {
    render(
      <Loading shape="demo">
        <Bone w="4rem" h="2rem" />
      </Loading>,
    );

    const status = screen.getByRole("status", { name: "Loading" });
    const shape = status.querySelector('[data-shape="demo"]')!;
    expect(shape).toHaveAttribute("aria-hidden", "true");
    expect(getComputedStyle(shape.firstElementChild!).width).toBe("64px"); // 4rem at the 16px root
  });

  it("keeps the hidden text one pixel in size, so it adds no scrolling", () => {
    render(<Placeholder heights={["1rem"]} />);

    const text = getComputedStyle(screen.getByText("Loading…"));
    expect([text.width, text.height]).toEqual(["1px", "1px"]);
  });
});
