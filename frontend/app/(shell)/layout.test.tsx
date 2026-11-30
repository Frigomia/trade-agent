import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));
vi.mock("@/lib/auth/session", () => ({ resolveSession: vi.fn() }));
vi.mock("@/components/shell/Sidebar", () => ({ Sidebar: () => null }));
vi.mock("@/components/shell/TabBar", () => ({ TabBar: () => null }));
vi.mock("@/components/shell/ThemeToggle", () => ({ ThemeToggle: () => null }));

import { redirect } from "next/navigation";
import { resolveSession } from "@/lib/auth/session";
import ShellLayout from "./layout";

describe("ShellLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects to /login when there is no session", async () => {
    vi.mocked(resolveSession).mockResolvedValue(null);

    await expect(ShellLayout({ children: null })).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/login");
  });

  it("redirects to /accept-invitation when the session isn't active yet (still invited)", async () => {
    vi.mocked(resolveSession).mockResolvedValue({
      userId: "u1",
      email: "a@example.com",
      role: "user",
      status: "invited",
    });

    await expect(ShellLayout({ children: null })).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/accept-invitation");
  });

  it("renders the shell for an active session, without redirecting", async () => {
    vi.mocked(resolveSession).mockResolvedValue({
      userId: "u1",
      email: "a@example.com",
      role: "user",
      status: "active",
    });

    const result = await ShellLayout({ children: null });

    expect(result).toBeTruthy();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("caps the page at 1440px and centres it on a very wide screen", async () => {
    vi.mocked(resolveSession).mockResolvedValue({
      userId: "u1",
      email: "a@example.com",
      role: "user",
      status: "active",
    });

    render(await ShellLayout({ children: <p>page</p> }));

    const main = getComputedStyle(screen.getByRole("main"));
    expect(main.maxWidth).toBe("1440px");
    expect(main.width).toBe("100%");
    expect(main.marginLeft).toBe("auto");
    expect(main.marginRight).toBe("auto");
  });
});
