# Preferences and Account on a wide screen: design direction

Date: 2026-11-30.

## Why

Both pages left a large empty area on the right on a wide screen.

## Shown

Three layouts, in dark, with the same content: A, two equal columns; B, settings rows, the name on
the left and the control on the right (`b-rows.html`, the one kept here); C, a summary band with
columns on Account and a form grid with a side rail on Preferences.

## Chosen

B, settings rows. The user's words: "We will go with option b. but first you need to fix the mobile
for account page."

The phone fix (the Telegram preview drawn over the switches, and Preferences running off the screen)
was made in the mock afterwards and checked at 320, 390, 430, 700 and 899px wide.

## What it means for the build

- One panel per page, divided into rows: name and short explanation on the left (320px), control on
  the right. Below 1180px a row stacks.
- Account on a computer no longer lists Track record, Signal backtest and Preferences (the sidebar
  has them). The phone keeps those links and the folded Change password row.
- Sign out moves into the Profile row.
- The Preferences save bar stays under the panel and in view.
- The row names and the short explanations new to this layout ("Profile", "Your data", "Applies at
  once" and the others) were proposed in the mock.
