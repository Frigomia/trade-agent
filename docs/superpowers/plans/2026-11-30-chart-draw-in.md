# Chart draw-in Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The share price, backtest and Portfolio value charts reveal their lines from left to right.

**Architecture:** Two CSS rules in `globals.css` keyed on data attributes: `[data-draw]` (the group of
lines and fill) and `[data-draw-end]` (the end dot). Each chart puts the attribute on its series and
gives it a React `key` made from the drawn data, so the animation replays only when that data changes.

**Tech Stack:** Next.js 16, React 19, MUI 9, SWR, hand-built SVG, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-30-chart-draw-in-design.md`

## Global Constraints

- Reveal: 600 ms, ease-out, left to right. End dot: appears after those 600 ms.
- All animation lives inside `@media (prefers-reduced-motion: no-preference)`.
- No animation on hover, touch or keyboard reading.
- Gridlines, axis labels, legends and hover markers are outside the animated group.
- No new dependency. Named exports. Follow `frontend/AGENTS.md`.
- Commands run from `frontend/`.
- Branch `feature/chart-draw-in`; signed commits; end commit messages with
  `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

1. New range picked, old data still drawn: dates and summary text describe the drawn data (Task 2).
2. Reading points with keyboard or pointer: the series is not remounted, so nothing replays (Tasks 2, 3).
3. Reduced motion: no animation, chart fully visible (Task 1).
4. After the reveal ends nothing stays clipped: no `forwards` fill (Task 1).
5. A new backtest result in an open panel replays; the same result re-rendered does not (Task 3).

---

### Task 1: The two motion rules

**Files:**
- Modify: `frontend/app/globals.css` (append at end)
- Modify: `DESIGN.md` (the "Charts are hand-built SVG" paragraph)
- Test: `frontend/app/chartMotion.test.ts` (create; read the CSS as `app/discoverMotion.test.ts` does)

**Interfaces:**
- Produces: attribute `data-draw` for an SVG `<g>` holding a chart's series; attribute
  `data-draw-end` for the end-dot element (SVG or HTML).

- [ ] **Step 1: Write the failing test**

```ts
describe("chart draw-in", () => {
  const start = css.indexOf("/* Charts draw in");
  const block = css.slice(start);

  it("only moves for people who have not asked for less motion", () => {
    expect(start).toBeGreaterThan(-1);
    expect(block).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*\[data-draw\] \{/);
  });

  it("reveals the series and then the end dot, leaving nothing clipped afterwards", () => {
    expect(block).toMatch(/\[data-draw\] \{\s*animation: 600ms ease-out chart-draw;/);
    expect(block).toMatch(/\[data-draw-end\] \{\s*animation: 150ms ease-out 600ms backwards chart-dot;/);
    expect(block).not.toMatch(/forwards|both/);
  });

  // Animating to `none` does not interpolate, so both ends of the clip are spelled out.
  it("names both ends of the clip", () => {
    expect(block).toMatch(/@keyframes chart-draw \{\s*from \{\s*clip-path: inset\(-10% 100% -10% -5%\) fill-box;/);
    expect(block).toMatch(/to \{\s*clip-path: inset\(-10% -5% -10% -5%\) fill-box;/);
  });
});
```

- [ ] **Step 2: Run** `npx vitest run app/chartMotion.test.ts` — Expected: FAIL (`start` is -1).

- [ ] **Step 3: Append the rules**, under the comment
  `/* Charts draw in from the left (price, backtest and Portfolio value); the end dot follows. */`:
  the two selectors inside the media query, then `@keyframes chart-draw` and
  `@keyframes chart-dot { from { opacity: 0; } }` with the exact values the test names.

- [ ] **Step 4: Add to `DESIGN.md`** after "the numbers beside it as text.": "A line chart draws in from
  the left (600 ms) when its data appears or changes, never on hover, and not under reduced motion."

- [ ] **Step 5: Run** `npx vitest run app/chartMotion.test.ts` — Expected: PASS.

- [ ] **Step 6: Commit** `feat: add the chart draw-in motion rules`

### Task 2: Share price chart

**Files:**
- Modify: `frontend/components/workbench/PriceChart.tsx`
- Modify: `frontend/components/discover/CompanyOverview.tsx:36`
- Test: `frontend/components/workbench/PriceChart.test.tsx` (create),
  `frontend/components/discover/CompanyOverview.test.tsx`

**Interfaces:**
- Consumes: `data-draw`, `data-draw-end` (Task 1); `testHistory(n, over)` from `./testData`.
- Produces: no new exports.

- [ ] **Step 1: Write the failing tests** in `PriceChart.test.tsx`

```tsx
const series = (c: HTMLElement) => c.querySelector("[data-draw]")!;
const view = (history: PriceHistory, range: HistoryRange = history.range) => (
  <PriceChart history={history} range={range} onRange={() => {}} />
);

it("draws the line and fill together, with the dot after them and the axes still", () => {
  const { container } = render(view(testHistory()));
  expect(series(container).querySelectorAll("path")).toHaveLength(2);
  expect(series(container).querySelector("line, text, circle")).toBeNull();
  expect(container.querySelector("circle[data-draw-end]")).not.toBeNull();
});

it("does not redraw while a point is being read", () => {
  const { container } = render(view(testHistory()));
  const before = series(container);
  fireEvent.keyDown(screen.getByRole("img", { name: /price chart/i }), { key: "ArrowLeft" });
  expect(series(container)).toBe(before);
});

it("redraws when new data arrives, not when a range is only picked", () => {
  const year = testHistory();
  const { container, rerender } = render(view(year));
  const before = series(container);
  rerender(view(year, "1m"));
  expect(series(container)).toBe(before);
  rerender(view(testHistory(10, { range: "1m" })));
  expect(series(container)).not.toBe(before);
});

it("describes the data drawn while the picked range is still loading", () => {
  render(view(testHistory(), "1m"));
  expect(screen.getByText(/One year shown, 30 days/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "1M" })).toHaveAttribute("aria-pressed", "true");
});
```

- [ ] **Step 2: Write the failing test** in `CompanyOverview.test.tsx`

```tsx
it("keeps the old chart and the range control while a new range loads", async () => {
  show();
  await screen.findByRole("img", { name: /Price chart/ });
  apiFetch.mockImplementation(() => new Promise(() => {}));
  fireEvent.click(screen.getByRole("button", { name: "1Y" }));
  expect(screen.getByRole("img", { name: /Price chart/ })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "1Y" })).toHaveAttribute("aria-pressed", "true");
});
```

- [ ] **Step 3: Run** `npx vitest run components/workbench/PriceChart.test.tsx components/discover/CompanyOverview.test.tsx`
  — Expected: the new tests FAIL.

- [ ] **Step 4: Implement.** In `PriceChart.tsx`: pass `history.range` (not `range`) to
  `buildPriceChart` and `RANGE_NAME`; the segmented control keeps `range`. Wrap the area and line
  paths in `<g key={`${history.range}|${clean[0].date}|${clean.length}`} data-draw="">`; give the
  circle `data-draw-end` and the same string, prefixed `dot|`, as its key.
  In `CompanyOverview.tsx` add `keepPreviousData: true` to the history `useSWR` options.

- [ ] **Step 5: Run** the Step 3 command plus `components/workbench/Workbench.test.tsx` — Expected: PASS.

- [ ] **Step 6: Commit** `feat: draw the share price chart in and keep it while a range loads`

### Task 3: Backtest and Portfolio value charts

**Files:**
- Modify: `frontend/components/backtests/BacktestChart.tsx`
- Modify: `frontend/components/portfolio/PortfolioChart.tsx`
- Test: `frontend/components/backtests/BacktestChart.test.tsx`,
  `frontend/components/portfolio/PortfolioChart.test.tsx`

**Interfaces:**
- Consumes: `data-draw`, `data-draw-end` (Task 1).

- [ ] **Step 1: Write the failing tests** in `BacktestChart.test.tsx` (uses the file's `chart`, `CURVE`, `NAME`)

```tsx
it("draws both lines and the fill together, and replays only for a new result", () => {
  const { container, rerender } = chart();
  const series = () => container.querySelector("[data-draw]")!;
  const before = series();
  expect(before.querySelectorAll("path")).toHaveLength(3);
  expect(before.querySelector("line, circle")).toBeNull();
  fireEvent.keyDown(screen.getByRole("img", { name: NAME }), { key: "ArrowRight" });
  rerender(<BacktestChart curve={{ ...CURVE }} startDate="2023-01-02" endDate="2026-09-30" />);
  expect(series()).toBe(before);
  rerender(<BacktestChart curve={{ ...CURVE, strategy: [10000, 9000, 9500] }} startDate="2023-01-02" endDate="2026-09-30" />);
  expect(series()).not.toBe(before);
});
```

- [ ] **Step 2: Write the failing tests** in `PortfolioChart.test.tsx`

```tsx
it("draws the lines in, redraws for another range, and leaves the gridlines still", () => {
  const { container } = render(
    <PortfolioChart snapshots={[snap("2026-09-10T00:00:00", 100), snap("2026-09-29T00:00:00", 120)]} />,
  );
  const before = container.querySelector("[data-draw]")!;
  expect(before.querySelector("polyline")).not.toBeNull();
  expect(before.querySelector("polygon")).not.toBeNull();
  expect(before.querySelector("line")).toBeNull();
  expect(container.querySelector("[data-draw-end]")).not.toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "All" }));
  expect(container.querySelector("[data-draw]")).not.toBe(before);
});

it("does not animate the sparkline", () => {
  const { container } = render(
    <PortfolioChart variant="sparkline" snapshots={[snap("2026-09-10T00:00:00", 100), snap("2026-09-29T00:00:00", 120)]} />,
  );
  expect(container.querySelector("[data-draw], [data-draw-end]")).toBeNull();
});
```

- [ ] **Step 3: Run** `npx vitest run components/backtests/BacktestChart.test.tsx components/portfolio/PortfolioChart.test.tsx`
  — Expected: the new tests FAIL.

- [ ] **Step 4: Implement.** Backtest: wrap the three series paths in
  `<g key={geometry.strategyPath + geometry.buyAndHoldPath} data-draw="">`; hover markers stay outside.
  Portfolio: let `const drawKey = `${range}|${points[0].created_at}|${points.length}``; wrap the
  polygon and polylines in `<g key={drawKey} data-draw={full ? "" : undefined}>`; give the end-dot
  `Box` `key={drawKey}` and `data-draw-end=""` (that Box exists only in the full variant).

- [ ] **Step 5: Run** the Step 3 command — Expected: PASS.

- [ ] **Step 6: Commit** `feat: draw the backtest and portfolio charts in`

### Task 4: Verify

- [ ] **Step 1:** `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` — all pass.
- [ ] **Step 2:** Real browser (Chrome, temporary `app/zz-*` route with intercepted API, deleted
  afterwards): for all three charts, screenshot mid-reveal and after; check that nothing stays
  clipped (line ends, end dot, 390px width), dashed lines stay dashed, and with reduced motion
  emulated the chart is complete at once.
- [ ] **Step 3:** ponytail-review and `/code-review low` on the branch diff.
