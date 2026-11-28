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
