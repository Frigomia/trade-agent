# Users, Usage and limits, Track record on a wide screen: design direction

Date: 2026-11-30.

## Why

The three pages left a large empty area on the right on a wide screen.

## Shown

Three layouts for the three pages, in dark, with the same content: A, wide tables with the supporting
panel on the right; B, settings rows like Preferences and Account; C, a side rail with the summary
and controls beside the list.

## Chosen

The user's words: "Uers option A, Usage and limits option C, Track record A." The mock of the chosen
combination is `chosen.html`.

## What it means for the build

- No page-specific width cap; the shared 1440px cap of the app is the limit.
- Side by side from 1180px, one column below it.
- Users: the person's panel beside the table from 1180px; below that their details open in the drawer.
- Usage and limits: a 300px rail (this month's totals, default limits, the privacy note) beside the
  table. "People near or at a limit" was new in the mock.
- Track record: from 1180px the calls are a table with a column per fact and the note on measuring
  sits beside the scores; below it the rows stay as they were.
