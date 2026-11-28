# Subpage Skeletons Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** While a subpage loads, show a skeleton that looks like that page.

**Architecture:** Two primitives (`Loading`, `Bone`) beside the existing `Placeholder`, and one skeleton component per page that reuses the page's real `Panel`, grid and spacing. The report page picks its skeleton from `?view=idea`.

**Tech Stack:** Next.js 16 App Router, React 19, MUI 9, SWR, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-28-loading-placeholders-design.md` (section "Revision, 2026-11-29")

## Global Constraints

- Continue on branch `feature/loading-placeholders`. Commit per task; push only when the owner asks.
- Load and follow Ponytail before coding; ponytail-review and `/code-review` before finishing.
- Bones are `var(--track)`, sizes in `rem` (hidden text in `"1px"`), no animation, no MUI `Skeleton` in new code, no new dependency, no hex colours.
- A skeleton shows only while the data is undefined and no error has arrived; never next to content or during a refresh.
- Skeletons take their panel, grid, gap and max width from the page they stand for. Layout differences between phone and desktop use `sx` breakpoints, never `useMediaQuery`.
- No heading element and no real-looking text inside a skeleton.
- Today and Portfolio keep `Placeholder`.
- Run commands from `frontend/`.

## Review Focus

1. A failed or timed-out read: error shown, skeleton gone (every page task).
2. A `?view=` value other than `idea` shows the holdings skeleton (Task 2).
3. A superseded discovery report keeps `view=idea` on the way to its successor (Task 2).
4. Usage admin never shows totals of zero before the users arrive (Task 5).
5. At 390 px no skeleton is wider than the screen (Task 6, browser).

---

### Task 1: Primitives

**Files:** Modify `components/ui/Placeholder.tsx`, `components/ui/Placeholder.test.tsx`

**Interfaces — Produces** (all from `@/components/ui/Placeholder`):
- `Loading({ shape, sx, children }: { shape: string; sx?: SxProps<Theme>; children: ReactNode })`: `role="status"`, `aria-label="Loading"`, hidden text `Loading…`, then one `aria-hidden="true"` box with `data-shape={shape}` that receives `sx` and holds `children`.
- `Bone({ w = "100%", h = "0.75rem", r = "999px", sx }: { w?: Size; h?: Size; r?: string; sx?: SxProps<Theme> })` with `type Size = string | { xs: string; md: string }`: a block with `maxWidth: "100%"`, `bgcolor: "var(--track)"`.
- `Placeholder` keeps its signature and is built on `Loading` (`shape="blocks"`) and `Bone` (`r="22px"`, `data-bone`).

- [ ] **Step 1: Failing test**

```tsx
it("wraps a page's skeleton in one loading status and hides the bones from screen readers", () => {
  render(
    <Loading shape="demo">
      <Bone w="4rem" h="2rem" />
    </Loading>,
  );

  const status = screen.getByRole("status", { name: "Loading" });
  const shape = status.querySelector('[data-shape="demo"]')!;
  expect(shape).toHaveAttribute("aria-hidden", "true");
  expect(getComputedStyle(shape.firstElementChild!).width).toBe("64px");
});
```

The existing test "draws one hidden block per height" changes its selector to `[data-bone]`; its other assertions stay.

- [ ] **Step 2:** `npx vitest run components/ui/Placeholder.test.tsx` → FAIL (`Loading` is not exported).
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit `refactor: add loading and bone primitives`

---

### Task 2: The two report skeletons

**Files:**
- Create: `components/skeletons/ReportSkeleton.tsx`
- Modify: `app/(shell)/today/[id]/page.tsx`; `components/discover/DiscoverCard.tsx`, `components/discover/CompanyOverview.tsx`, `components/discovery/OpportunityCard.tsx`, `components/discovery/TopOpportunity.tsx` (report links)
- Test: `app/(shell)/today/[id]/page.test.tsx` and the four components' tests that assert a report `href`

**Interfaces — Produces:** `HoldingsReportSkeleton()` (`shape="holdings-report"`) and `IdeaReportSkeleton()` (`shape="idea-report"`). `reportHref(id: number): string` is not added: each discovery link appends `?view=idea` in place.

- **Holdings shape** follows `RecommendationDetailDesktop` (md: column `maxWidth: 760, mx: "auto"`; hero panel with title bone, price bone, a three-column row of bones; then a text panel; then a decision panel) and on phones the column of `today/[id]/page.tsx` (title and price bones, evidence panel, decision panel).
- **Idea shape** follows `Workbench`: logo circle (44 / 56 px) with two bones; a tab strip pill (`data-part="tabs"`, full width on phones, content width at md); grid `{ xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 300px" }`, `gap: 3`, with two panels of text bones left and, at md only, a rail panel (`data-part="rail"`). On phones a summary panel sits above the tabs.

- [ ] **Step 1: Failing tests** (`search` is the file's `URLSearchParams` variable)

```tsx
const shape = () => screen.getByRole("status", { name: "Loading" }).querySelector("[data-shape]")!;

it.each([
  ["view=idea", "idea-report"],
  ["", "holdings-report"],
  ["view=other", "holdings-report"],
])("loads with the matching skeleton (%s)", (query, expected) => {
  search = new URLSearchParams(query);
  apiFetch.mockImplementation(() => new Promise(() => {}));
  renderFresh(<RecommendationDetailPage />);

  expect(shape()).toHaveAttribute("data-shape", expected);
});

it("keeps the idea mark when a superseded idea opens its successor", async () => {
  search = new URLSearchParams("view=idea");
  apiFetch.mockImplementation(() => Promise.resolve(rec({ status: "SUPERSEDED", successor_id: 2 })));
  renderFresh(<RecommendationDetailPage />);

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/today/2?from=superseded&view=idea"));
});
```

In the component tests change each expected discovery report `href` from `/today/<id>` to `/today/<id>?view=idea`. Links to holdings reports (`RecommendationCard`, `lib/alerts.ts`) do not change.

- [ ] **Step 2:** `npx vitest run "app/(shell)/today/[id]/page.test.tsx" components/discover components/discovery` → FAIL.
- [ ] **Step 3:** Implement. The `Suspense` fallback goes back to `<BackRow />` alone (the address is not known there).
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit `feat: load each report with a skeleton of its own layout`

---

### Task 3: Company page and scan results

**Files:**
- Create: `components/skeletons/CompanySkeleton.tsx`, `components/skeletons/ScanResultsSkeleton.tsx`
- Modify: `components/discover/CompanyOverview.tsx` (the `!data` branch), `app/(shell)/today/scan/page.tsx` (the loading line)
- Test: `components/discover/CompanyOverview.test.tsx`, `app/(shell)/today/scan/page.test.tsx`

**Interfaces — Produces:** `CompanySkeleton()` (`shape="company"`; the real back button stays above it) and `ScanResultsSkeleton()` (`shape="scan-results"`).

- **Company:** 56 px logo circle with three bones; grid `{ xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 300px" }`, `gap: 3`: research panel (md column 2, rows 1 to 3; first on phones), price panel with a `14rem` chart bone, facts panel with a two-column list of five bone pairs.
- **Scan results:** the panels of `components/discovery/ScanResults.tsx` in their order, with their padding.

- [ ] **Step 1: Failing tests**

```tsx
// CompanyOverview.test.tsx
it("loads with a skeleton of the company page", () => {
  apiFetch.mockImplementation(() => new Promise(() => {}));
  render(<SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}><CompanyOverview ticker="HLDN" /></SWRConfig>);

  expect(screen.getByRole("status", { name: "Loading" }).querySelector('[data-shape="company"]')).not.toBeNull();
  expect(screen.getByRole("link", { name: "Back to Discover" })).toBeInTheDocument();
});
```

```tsx
// today/scan/page.test.tsx
it("loads with a skeleton of the scan results", () => {
  apiFetch.mockImplementation(() => new Promise(() => {}));
  renderPage();

  expect(screen.getByRole("status", { name: "Loading" }).querySelector('[data-shape="scan-results"]')).not.toBeNull();
});
```

An existing test that expects the text "Loading the scan results…" now expects the status named `Loading`. In both files add to the existing failed-read test: `expect(screen.queryByRole("status", { name: "Loading" })).not.toBeInTheDocument();` (write that test if there is none, with the page's error text).

- [ ] **Step 2:** `npx vitest run components/discover/CompanyOverview.test.tsx "app/(shell)/today/scan/page.test.tsx"` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit `feat: skeletons for the company page and scan results`

---

### Task 4: Track record, account and preferences

**Files:**
- Create: `components/skeletons/TrackRecordSkeleton.tsx`, `components/skeletons/AccountSkeleton.tsx`, `components/skeletons/PreferencesSkeleton.tsx`
- Modify: `app/(shell)/more/track-record/page.tsx`, `app/(shell)/more/account/page.tsx`, `app/(shell)/more/preferences/page.tsx`
- Test: the three `page.test.tsx` files

**Interfaces — Produces:** `TrackRecordSkeleton()` (`shape="track-record"`), `AccountSkeleton()` (`shape="account"`), `PreferencesSkeleton()` (`shape="preferences"`). Each page keeps its real `PageHeader` above.

- **Track record** (`!data && !error`): summary panel (two columns from `sm`: label, big number, bar) and a list panel of five rows (two bones left, two right, divider lines).
- **Account** (`!meError && !me?.email`): the page's two-column grid with the same `sx`: left identity panel (48 px circle and two bones), usage panel, key panel, Telegram panel, a links panel of rows; right password panel, data panel, button bone.
- **Preferences** (`!data`): `maxWidth: 760` column of panels `20px 24px`, each a title bone, a hint bone and a control bone shaped like the control: segmented pill, chips, text box, two fields, appearance pill, two switch rows.

- [ ] **Step 1: Failing tests.** In each file, with `apiFetch` never resolving, assert `screen.getByRole("status", { name: "Loading" }).querySelector('[data-shape="<shape>"]')` is not null and the page's level 1 heading is shown (`Track record`, `Account`, `Preferences`); and, with the read rejecting, that the page's error text shows and the status named `Loading` is gone. `renderFresh()` is each file's helper.
- [ ] **Step 2:** `npx vitest run "app/(shell)/more"` → FAIL.
- [ ] **Step 3:** Implement. Existing tests that read another `status` element wait for the skeleton to go first, as `pageStatus()` does in the preferences test; assertions do not change.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit `feat: skeletons for track record, account and preferences`

---

### Task 5: Plan and usage admin

**Files:**
- Create: `components/skeletons/PlanSkeleton.tsx`, `components/skeletons/UsageSkeleton.tsx`
- Modify: `app/(shell)/portfolio/plan/page.tsx` (replace the `Skeleton` of height 72), `app/(shell)/admin/usage/page.tsx` (the table panel)
- Test: both `page.test.tsx` files

**Interfaces — Produces:** `PlanSkeleton()` (`shape="plan"`, follows `components/plan/PlanForm.tsx`: its panel with amount field, switch and button bones, and a result panel below) and `UsageSkeleton()` (`shape="usage"`: the table panel `4px 20px` with a header row and four rows of four bones).

- [ ] **Step 1: Failing tests**

```tsx
// admin/usage/page.test.tsx
it("shows no totals before the users are read", () => {
  apiFetch.mockImplementation(() => new Promise(() => {}));
  renderFresh(<AdminUsagePage />);

  expect(screen.queryByText("Total")).not.toBeInTheDocument();
  expect(document.querySelector('[data-shape="usage"]')).not.toBeNull();
});
```

`DefaultLimitsPanel` stays on screen and loads by itself. In `plan/page.test.tsx`: with `/portfolio/summary` never resolving, `[data-shape="plan"]` is present; after it rejects, it is absent and "Could not load your portfolio." shows. In the usage test file a rejected read shows "Could not load usage." and no `[data-shape="usage"]`.

- [ ] **Step 2:** `npx vitest run "app/(shell)/portfolio/plan/page.test.tsx" "app/(shell)/admin/usage/page.test.tsx"` → FAIL.
- [ ] **Step 3:** Implement (`!users && !loadError` for usage; on a failed first read the table panel is not drawn).
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit `feat: skeletons for the plan page and usage admin`

---

### Task 6: Browser check and finish

**Files:** temporary `app/zz-sk/**` (deleted before finishing); skeletons as tuning requires.

- [ ] **Step 1:** Render each page on a temporary route outside `(shell)` and answer `NEXT_PUBLIC_API_URL` with fixtures from the page tests after a delay (Playwright). Use a fresh folder name if the dev server misbehaves.
- [ ] **Step 2:** At 1280 px light and 390 px dark, for all nine skeletons, measure panel boxes loading and loaded and look at both screenshots. Each skeleton panel starts within 16 px of its loaded panel and the column arrangement matches; no sideways overflow, no console errors. Tune and repeat.
- [ ] **Step 3:** Delete the route. `npm run lint && npx tsc --noEmit && npm test && npm run build` → all pass (rerun the build once if it stops on the Next.js notice; do not upgrade).
- [ ] **Step 4:** ponytail-review and `/code-review`; fix concrete findings.
- [ ] **Step 5:** Commit `fix: match the skeletons to the loaded pages`
