# Loading Placeholders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hold the layout with grey blocks while the report page, Preferences, Portfolio and Today wait for data.

**Architecture:** One shared `Placeholder` component draws blocks in the track colour. Each page renders it only while the data it stands for is undefined and no error has arrived. No data fetching changes.

**Tech Stack:** Next.js 16 App Router, React 19, MUI 9 (`Box` and `sx`), SWR, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-28-loading-placeholders-design.md`

## Global Constraints

- Branch `feature/loading-placeholders` from `master`. Commit locally per task; push and open a PR only when the owner asks.
- Load and follow Ponytail before coding, and ponytail-review plus `/code-review` before finishing (`AGENTS.md`).
- Placeholder colour is `var(--track)`; sizes are in `rem`; no animation; no MUI `Skeleton`; no new dependency; no hex colours.
- A placeholder never shows next to real content, after a failed read, or during a refresh of data already on screen.
- Do not reserve space for cards that only sometimes exist (drift card, recurring notices, Claude key banner, portfolio alerts, watchlist insights). Discover is not changed.
- Run commands from `frontend/`.

## Review Focus

1. A read fails or times out: the error shows and the placeholder is gone (Tasks 1 to 4).
2. A revisit with saved data: no placeholder flashes while it refreshes (Task 2).
3. A superseded report redirecting to its successor: a placeholder, not a blank page (Task 1).
4. A scan already running before saved ideas arrive: scan progress shows, not a placeholder (Task 4).
5. A report address that is not a number: "Recommendation not found." and no placeholder (Task 1).

---

### Task 1: Placeholder component and the report page

**Files:**
- Create: `frontend/components/ui/Placeholder.tsx`, `frontend/components/ui/Placeholder.test.tsx`
- Modify: `frontend/app/(shell)/today/[id]/page.tsx` (the `Suspense` fallback and the `return null` branch of `body()`)
- Test: `frontend/app/(shell)/today/[id]/page.test.tsx`

**Interfaces:**
- Produces: `type BlockHeight = string | { xs: string; md: string }` and `export function Placeholder({ heights, sx }: { heights: BlockHeight[]; sx?: SxProps<Theme> }): React.JSX.Element` in `@/components/ui/Placeholder`. It renders one element with `role="status"` and `aria-label="Loading"`, holding visually hidden text `Loading…` (a local `visuallyHidden` style object, as in `components/portfolio/RiskPanel.tsx`; `@mui/utils` is not a direct dependency) and one `aria-hidden` box per height, in a grid with `gap: 2`, each `borderRadius: "22px"`, `bgcolor: "var(--track)"`.

- [ ] **Step 1: Write the failing component test**

```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Placeholder } from "./Placeholder";

describe("Placeholder", () => {
  it("announces loading once and draws one hidden block per height", () => {
    render(<Placeholder heights={["14rem", { xs: "8rem", md: "6rem" }]} />);

    const status = screen.getByRole("status", { name: "Loading" });
    expect(status).toHaveTextContent("Loading…");
    const blocks = status.querySelectorAll('[aria-hidden="true"]');
    expect(blocks).toHaveLength(2);
    expect(getComputedStyle(blocks[0]).height).toBe("14rem");
  });
});
```

- [ ] **Step 2: Write the failing page tests** (inside `describe("RecommendationDetailPage")`, using the file's `rec()` and `renderFresh`)

```tsx
const loading = () => screen.queryByRole("status", { name: "Loading" });

it("holds the page with a placeholder until the report arrives", async () => {
  let answer: (value: RecommendationOut) => void = () => {};
  apiFetch.mockImplementation(() => new Promise((resolve) => { answer = resolve; }));
  renderFresh(<RecommendationDetailPage />);
  expect(loading()).toBeInTheDocument();

  answer(rec());
  expect(await screen.findByText("NVDA")).toBeInTheDocument();
  expect(loading()).not.toBeInTheDocument();
});

it("drops the placeholder when the read fails", async () => {
  apiFetch.mockImplementation(() => Promise.reject(new FakeApiError(500, "Server trouble")));
  renderFresh(<RecommendationDetailPage />);

  expect(await screen.findByText("Server trouble")).toBeInTheDocument();
  expect(loading()).not.toBeInTheDocument();
});

it("keeps the placeholder while a superseded report opens its successor", async () => {
  apiFetch.mockImplementation(() => Promise.resolve(rec({ status: "SUPERSEDED", successor_id: 2 })));
  renderFresh(<RecommendationDetailPage />);

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/today/2?from=superseded"));
  expect(loading()).toBeInTheDocument();
});
```

Also add `expect(screen.queryByRole("status", { name: "Loading" })).not.toBeInTheDocument();` to the existing test "never calls the API for a non-numeric id".

- [ ] **Step 3: Run and watch them fail**

Run: `npx vitest run components/ui/Placeholder.test.tsx "app/(shell)/today/[id]/page.test.tsx"`
Expected: FAIL, `Placeholder` cannot be resolved and no element with role `status` named `Loading`.

- [ ] **Step 4: Implement `Placeholder`, then use it in the page**

In `body()` replace the `return null` for "loading, or on the way to the newer analysis" with `<Placeholder heights={["14rem", "12rem"]} sx={{ width: "100%", maxWidth: { xs: 480, md: 760 }, mx: { md: "auto" } }} />`. The `Suspense` fallback renders `BackRow` followed by the same element (define it once as a constant in the file).

- [ ] **Step 5: Run the same command.** Expected: PASS.

- [ ] **Step 6: Commit** `feat: show a placeholder while a report loads`

---

### Task 2: Preferences

**Files:**
- Modify: `frontend/app/(shell)/more/preferences/page.tsx` (`PreferencesPage`)
- Test: `frontend/app/(shell)/more/preferences/page.test.tsx`

**Interfaces:**
- Consumes: `Placeholder` from Task 1.

- [ ] **Step 1: Write the failing tests**

```tsx
const loading = () => screen.queryByRole("status", { name: "Loading" });

it("shows the heading and a placeholder while the preferences load", () => {
  apiFetch.mockImplementation(() => new Promise(() => {}));
  renderFresh();

  expect(screen.getByRole("heading", { level: 1, name: "Preferences" })).toBeInTheDocument();
  expect(loading()).toBeInTheDocument();
});

it("drops the placeholder when the preferences cannot be read", async () => {
  apiFetch.mockImplementation(() => Promise.reject(new Error("down")));
  renderFresh();

  expect(await screen.findByText("Could not load your preferences.")).toBeInTheDocument();
  expect(loading()).not.toBeInTheDocument();
});

it("shows saved preferences at once, with no placeholder, while they refresh", () => {
  apiFetch.mockImplementation(() => new Promise(() => {}));
  render(
    <SWRConfig value={{ provider: () => new Map(), fallback: { "/preferences": LOADED } }}>
      <PreferencesPage />
    </SWRConfig>,
  );

  expect(screen.getByDisplayValue("long term")).toBeInTheDocument();
  expect(loading()).not.toBeInTheDocument();
});
```

- [ ] **Step 2: Run** `npx vitest run "app/(shell)/more/preferences/page.test.tsx"`. Expected: the first test FAILS (no heading while loading).

- [ ] **Step 3: Implement.** While `!data` render the same `PageHeader` (same title and subtitle, held in one constant used by both states) and `<Placeholder heights={["7rem", "9rem", "11rem", "12rem"]} sx={{ maxWidth: 760 }} />`.

- [ ] **Step 4: Run the same command.** Expected: PASS.

- [ ] **Step 5: Commit** `feat: show a placeholder while preferences load`

---

### Task 3: Portfolio

**Files:**
- Modify: `frontend/app/(shell)/portfolio/page.tsx`
- Test: `frontend/app/(shell)/portfolio/page.test.tsx`

**Interfaces:**
- Consumes: `Placeholder` from Task 1.

- [ ] **Step 1: Write the failing tests** (inside `describe("PortfolioPage")`)

```tsx
const loading = () => screen.queryByRole("status", { name: "Loading" });

it("holds the overview, allocation and holdings with a placeholder while they load", () => {
  handlers["GET /portfolio/summary"] = () => new Promise(() => {});
  renderFresh();

  expect(screen.getByRole("heading", { level: 1, name: "Portfolio" })).toBeInTheDocument();
  expect(loading()).toBeInTheDocument();
});

it("replaces the placeholder with the holdings", async () => {
  renderFresh();

  expect(await screen.findByText("Apple Inc.")).toBeInTheDocument();
  expect(loading()).not.toBeInTheDocument();
});

it("drops the placeholder when the portfolio cannot be read", async () => {
  handlers["GET /portfolio/summary"] = () => { throw new Error("down"); };
  renderFresh();

  expect(await screen.findByText("Could not load your portfolio.")).toBeInTheDocument();
  expect(loading()).not.toBeInTheDocument();
});
```

- [ ] **Step 2: Run** `npx vitest run "app/(shell)/portfolio/page.test.tsx"`. Expected: the first test FAILS.

- [ ] **Step 3: Implement.** When `!summary && !summaryError`, render `<Placeholder heights={[{ xs: "26rem", md: "13rem" }, { xs: "30rem", md: "20rem" }, "16rem"]} />` where the overview panel starts.

- [ ] **Step 4: Run the same command.** Expected: PASS.

- [ ] **Step 5: Commit** `feat: show a placeholder while the portfolio loads`

---

### Task 4: Today

**Files:**
- Modify: `frontend/components/discovery/DiscoveryFeed.tsx`
- Test: `frontend/components/discovery/DiscoveryFeed.test.tsx` (its `renderFeed(ideas, over)` helper)

**Interfaces:**
- Consumes: `Placeholder` from Task 1.

- [ ] **Step 1: Write the failing tests**

```tsx
const loading = () => screen.queryByRole("status", { name: "Loading" });

it("shows a placeholder, not 'No scan yet', before the saved ideas arrive", () => {
  renderFeed(undefined);

  expect(loading()).toBeInTheDocument();
  expect(screen.queryByText("No scan yet")).not.toBeInTheDocument();
});

it("shows the scan bar instead of a placeholder when the ideas cannot be read", () => {
  renderFeed(undefined, { loadError: new Error("down") });

  expect(screen.getByText("Your saved ideas are unavailable right now.")).toBeInTheDocument();
  expect(screen.getByText("No scan yet")).toBeInTheDocument();
  expect(loading()).not.toBeInTheDocument();
});

it("shows a running scan instead of a placeholder", () => {
  renderFeed(undefined, { running: true });

  expect(screen.getByText("Scanning now")).toBeInTheDocument();
  expect(loading()).not.toBeInTheDocument();
});
```

- [ ] **Step 2: Run** `npx vitest run components/discovery/DiscoveryFeed.test.tsx`. Expected: the first test FAILS.

- [ ] **Step 3: Implement.** `const loading = !ideas && !loadError && !running && !job;`. While loading, the section renders `<Placeholder heights={[{ xs: "5.5rem", md: "3.5rem" }, "18rem", { xs: "30rem", md: "13rem" }]} />` in place of `ScanBar` (scan bar, top idea, other ideas); `startError` still shows.

- [ ] **Step 4: Run** `npx vitest run components/discovery/DiscoveryFeed.test.tsx "app/(shell)/today/page.test.tsx"`. Expected: PASS. A page test that clicks the scan button before the ideas arrive now has to `await` the button; change only the waiting, not what it asserts.

- [ ] **Step 5: Commit** `feat: show a placeholder while Today's ideas load`

---

### Task 5: Browser check and finish

**Files:**
- Temporary only: `frontend/app/zz-load/**` (deleted before finishing)
- Modify if needed: the heights chosen in Tasks 1 to 4

- [ ] **Step 1: Render the four real pages** on a temporary route outside `(shell)` (`export { default } from "../../(shell)/..."`; the report page under `zz-load/report/[id]`). The dev server remembers deleted route names, so use a fresh folder name if one misbehaves.
- [ ] **Step 2: In Chrome with Playwright**, answer requests to `NEXT_PUBLIC_API_URL` with the fixtures from the page tests after a 1500 ms delay. At 1280 px light and 390 px dark, screenshot each page while loading and after loading.
- [ ] **Step 3: Compare.** The first block's top is within 8 px of the first panel's top, and its height within 25% of that panel's. Tune the `rem` values and repeat until it holds; no console errors, no sideways overflow.
- [ ] **Step 4: Delete the temporary route**, then run `npm run lint && npx tsc --noEmit && npm test && npm run build`. Expected: all pass. The build may stop once on the Next.js security notice: rerun it, do not run the upgrade.
- [ ] **Step 5: Run ponytail-review and `/code-review`**, fix concrete findings, rerun affected checks.
- [ ] **Step 6: Commit** any height changes `fix: size loading placeholders to the loaded panels`
