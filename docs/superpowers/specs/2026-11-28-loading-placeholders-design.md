# Loading placeholders: short design

## Intent

Opening a page should not make things appear late and push the layout around, so the page fade
(PR #326) feels smooth. Done means: on the four pages below, grey blocks shaped like the content hold
its place until the data arrives.

## Non-goals

- Making data load faster, preloading it, or rendering these pages on the server.
- Reserving space for cards that only sometimes exist: the drift card, recurring notices, the Claude
  key banner, portfolio alerts and watchlist insights. They can still push content down.
- Discover (it already has placeholders) and pages other than the four.
- Any new visual style. `DESIGN.md` already says: "Loading uses Track skeletons with the same shape
  as the content."

## Anti-goals

- A placeholder that stays on screen after a failed read, or next to the real content.
- A placeholder on a revisit that already has saved data, or during a background refresh.
- Showing wrong text while loading (Today's scan bar says "No scan yet" before it knows).

## Approaches

| | How | Trade-off |
|---|---|---|
| **A. Placeholders (chosen)** | Each page draws Track blocks shaped like its content | Small, per page; the wait is unchanged, the layout holds |
| B. Load on the server first | The page appears complete | Clicks feel slower; large rewrite of client pages |
| C. Preload data early | First visits often instant | Extra requests against rate limits; slow networks still jump |

A was picked by the owner on 2026-11-28.

## How

- One shared component, `components/ui/Placeholder.tsx`, drawing blocks of given heights in the
  `--track` colour, announced to screen readers as loading. It follows the plain Track
  box already used by Discover, `OverviewStrip` and `RiskPanel` (no MUI `Skeleton`, no animation).
- A page shows it only while the data it stands for is undefined and no error has arrived.
- Order of work: report page (`/today/[id]`), Preferences, Portfolio, Today.

## Left to the builder

Exact block heights, tuned in the browser so the first panels keep their top position and roughly
their height at 1280 px and 390 px.

## Revision, 2026-11-29: subpages resemble their page

Asked for by the owner after trying the blocks: a subpage's placeholder looks like the page that is
coming (title, panels, columns, lines), not a few large blocks. Approved 2026-11-29.

- **Pages:** the holdings report and the discovery report (`/today/[id]`), company page, scan
  results, track record, plan, account, preferences and usage admin. This replaces the blocks of the
  report page and Preferences. Today and Portfolio stay as they are.
- **How:** one skeleton per page built from the page's real `Panel`, grid and spacing, with small
  grey bones in `--track` where text, controls and images go. Still no animation, no MUI `Skeleton`
  in the new skeletons, announced once as loading, bones hidden from screen readers.
- **Which report:** links to discovery reports carry `?view=idea`; no mark means a holdings report.
  The mark only chooses the skeleton. An old, shared or Telegram link to a discovery report shows the
  holdings shape until the data arrives.
- **Also fixed on the way:** usage admin shows "Total 0 runs" before the users are read.
- **Non-goals:** recurring plans, backtests, Connect Claude, the admin user list, and the tabs of
  the plan page that already have placeholders.
- **Done means:** at 1280 px and 390 px the panels of each skeleton start within 16 px of the loaded
  panels and have the same column arrangement. Heights follow the content and may differ.

## Revision, 2026-11-29: Today and Portfolio too

Asked for by the owner: Today's discovery section and Portfolio get skeletons of their own shape, on
the same rules as the subpages above, replacing the plain blocks. The shared block component is gone.
