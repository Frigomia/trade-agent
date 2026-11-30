# Preferences and Account as cards: design direction

Date: 2026-11-30. Replaces the settings rows of `../settings-layout/`.

## Why

The other pages (Portfolio, Today, Users) give each section its own card; the single sheet of rows on
Preferences and Account did not follow that pattern.

## Shown

Three card layouts for both pages, in dark, with and without Telegram: A, full-width cards and pairs;
B, a wide column with a 380px side column; C, a grid of cards three across.

## Chosen

The user's words: "B". The mock of it is `chosen.html` (add `?tg=off` for a server without Telegram).

## What it means for the build

- One card per section. From 1180px a wide column and a 380px side column; below it one column in the
  order a phone reads.
- Account: usage, Claude and Telegram in the wide column; profile, password and data beside them.
- Preferences: risk, sectors, notes and the contribution plan in the wide column; the save bar,
  appearance and automation beside them. The side column stays in view and scrolls in a short window.
  Below 1180px the save bar ends the form and sticks to the bottom.
- As before, a computer leaves out the links the sidebar has; a phone keeps them and the folded
  Change password row.
