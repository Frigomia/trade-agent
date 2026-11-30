# Design records

Static HTML mocks and the decisions behind them. Nothing here is shipped code: the app is in `frontend/`, and `docs/ARCHITECTURE.md` is the design spec for data, API and agents.

## How a decision is recorded

Every folder is one feature. Its `direction-approved.md` is the gate file and the single place that says:

- which options were shown,
- which one was chosen, with the user's own words,
- what that choice means for the build (and what is still open).

A folder may also have a `SPEC.md` (or `README.md`) with the element-to-backend mapping and the open questions. When the two disagree, the gate file wins.

## Index

| Folder | Feature | Chosen | Date | Status |
|---|---|---|---|---|
| [admin-layout](admin-layout/direction-approved.md) | Users, Usage and limits, Track record on a wide screen | A (Users, Track record), C (Usage and limits) | 2026-11-30 | Built |
| [settings-cards](settings-cards/direction-approved.md) | Preferences and Account, one card per section | B, wide column and side column | 2026-11-30 | Built |
| [settings-layout](settings-layout/direction-approved.md) | Preferences and Account on a wide screen | B, settings rows | 2026-11-30 | Replaced by settings-cards (its styles are still loaded by the newer mocks) |
| [etf-ideas](etf-ideas/SPEC.md) | ETF ideas: the Today card and the recommendation page for a UCITS ETF idea ([#296](https://github.com/Frigomia/trade-agent/issues/296), task 11) | Today card from option A, Overview from option C, merged into `etf-idea.html` | 2026-11-16 | Built (#296) |
| [reopen-saved-company](reopen-saved-company/SPEC.md) | Reopen a saved company from Discover: status strip, decision rail and chips ([#283](https://github.com/Frigomia/trade-agent/issues/283)) | Option C plus D, chosen in chat; mock approved | 2026-11-09 | Built (#283) |
| [scan-results](scan-results/SPEC.md) | Scan results: what a scan set aside and why ([#196](https://github.com/Frigomia/trade-agent/issues/196)) | Approved as proposed | 2026-10-28 | Built (#196) |
| [auth-redesign](auth-redesign/SPEC.md) | The modern soft look for the signed-out screens (Sign in, Set your password, Reset your password), from the owner's reference image | Approved as D1 (2026-11-03) | 2026-11-03 | Built (PR: the signed-out screens) |
| [admin](admin/SPEC.md) | Soft restyle of Admin: Users, Usage and limits ([#195](https://github.com/Frigomia/trade-agent/issues/195), next screens) | Approved as proposed | 2026-10-27 | Built (#195: Admin) |
| [backtest](backtest/SPEC.md) | Soft restyle of the Signal backtest ([#195](https://github.com/Frigomia/trade-agent/issues/195), next screen) | Approved as proposed | 2026-10-27 | Built (#195: Signal backtest) |
| [recommendations](recommendations/SPEC.md) | Soft restyle of the recommendation page and Track record ([#195](https://github.com/Frigomia/trade-agent/issues/195), next screens) | Approved as proposed (recommendation page first) | 2026-10-27 | Built (#195: the recommendation page, then Track record) |
| [chat](chat/SPEC.md) | Soft restyle of Chat ([#195](https://github.com/Frigomia/trade-agent/issues/195), next screen) | Approved as proposed | 2026-10-27 | Built (#195 next screen) |
| [account](account/SPEC.md) | Soft restyle of Account and Preferences ([#195](https://github.com/Frigomia/trade-agent/issues/195), second screen) | Approved as proposed | 2026-10-27 | Built (#195 second screen: Account, then Preferences) |
| [plan](plan/SPEC.md) | Soft restyle of the Plan views: This month, Saved plans, Orders ([#195](https://github.com/Frigomia/trade-agent/issues/195), first screen) | Approved as proposed | 2026-10-26 | Built (#195 first screen) |
| [discover-company](discover-company/direction-approved.md) | Basic company overview and single-company Analyze (#193, #194) | Approved layout and policies | 2026-10-26 | Implementation supplied by feature/discover-company-analysis |
| [today-discovery](today-discovery/direction-approved.md) | Today with discovery sections | Soft (`v2-b-soft`) | 2026-10-20 | Built (#145, #147, #148, #157, #170); the Today search bar was dropped ([#211](https://github.com/Frigomia/trade-agent/issues/211)) |
| [company-overview](company-overview/direction-approved.md) | Company detail page | Workbench | 2026-10-20 | Built (#149, #150, #158 to #161); catalyst dates and bull-claim statuses are not built ([#198](https://github.com/Frigomia/trade-agent/issues/198)) |
| [portfolio](portfolio/direction-approved.md) | Portfolio page | Explorer | 2026-10-20 | Built |
| [discover](discover/direction-approved.md) | Discover (watchlist) | List | 2026-10-20 | Built (#168, #169, #176, #177); company overview and Analyze added by feature/discover-company-analysis (#193, #194) |

Palette note: the mocks use the Soft palette (blue accent) described in `DESIGN.md`. Folders drawn in the earlier teal "Emerald Glass" look, and the sign-in restyle that `auth-redesign` replaced, were removed (see the last section).

"Built" means the feature exists in `frontend/`, with what is still missing named in the Status column; "Designed" means the direction is approved and the build waits on the backend gaps listed in that folder's `SPEC.md`. The open decisions of a folder are in the "Decisions for you" list of its `SPEC.md`, each marked resolved (with the date and the pull request) or open (with the ticket that owns it).

## Rules for new design work

1. Show three real options, wait for the choice, then write `direction-approved.md` with the user's words before building.
2. Keep only the chosen option, its shared CSS and JS, the spec and a few screenshots in the folder. The options that were not chosen live in the pull request and in git history; do not leave them in the tree.
3. Give a folder a `SPEC.md`, not a `README.md`, when it maps the design to the backend.
4. Screenshots are regenerated, not stored: a folder's `shots/.gitignore` keeps them out of git (the older folders still hold the chosen option's shots).

## Shared files and dependencies

- `today-discovery/lib.css` and `lib.js` are the shell (sidebar, phone frame, icons, sample-data helpers) for `today-discovery`, `company-overview`, `portfolio` and `discover`.
- `company-overview/soft.css` (the Soft theme) and `co.css` (section components) are loaded by `portfolio` and `discover` as well.
- Do not delete these without updating the pages that load them.

## Regenerating screenshots

`docs/design/tools/shootall.sh <folder> <page>:<key>` renders the desktop, phone and states sections in dark and light with headless Chrome, for example:

```
WIN=1340 docs/design/tools/shootall.sh discover dc-a-list:dca
```

It works for the four folders whose pages have those sections (`today-discovery`, `company-overview`, `portfolio`, `discover`). The older folders' screenshot scripts were machine-specific and tied to drafts that are gone, so they were removed; open the page in a browser (`?theme=dark` for dark) to see it.

## Where the pruned options went

The options that were not chosen, and the old per-folder screenshot scripts, were removed in the design-docs cleanup. They are in git history before commit `18ce2f5`, for example `git show 18ce2f5:docs/design/telegram/a-quiet-panel.html`.

Later the whole `mockups`, `empty-states`, `claude-keys`, `scheduled-analysis`, `telegram`, `contribution-planner`, `portfolio-nav`, `orders-tab`, `order-tickets` and `signin` folders were removed. Their last copy is at commit `2ce8dd8`, for example `git show 2ce8dd8:docs/design/telegram/direction-approved.md`.
