# Charts draw in from left to right

Status: approved 2026-11-30.

## Intent

The owner asked to animate the graphs: the share price chart (company page and recommendation
page), the backtest chart, and the Portfolio value chart (added on my proposal, so all line charts
behave the same).

## Behaviour

- The lines and their fill are revealed from left to right in 600 ms, ease-out.
- Gridlines, axis labels and legends do not move.
- Charts with an end dot (share price, Portfolio) show it once the line has reached it.
- It plays when a chart first appears, when the range changes, and for a new backtest result. It
  does not play on hover, touch or keyboard reading.
- With the reduced-motion setting there is no animation.
- On the company page, picking a new range keeps the old chart and the range control on screen
  until the new history arrives, as the recommendation page already does. While it waits, the dates
  and the text under the chart describe the data that is drawn, not the range just picked.

## Not in scope

- The allocation donut, the Portfolio sparkline variant and other non-line graphics.
- Five-year ticks repeating the same year when there are only a few days of history.

## Approaches

1. **CSS clip reveal (picked).** One keyframe in `globals.css`; works for solid lines, dashed lines
   and fills alike.
2. Stroke "pen" drawing. Breaks the dashed lines and leaves the fill to a second animation.
3. Morphing the old line into the new one. Much more code, because each range has a different
   number of points, and no chart library is allowed.

## Constraints

No new dependency. Charts stay hand-built SVG.
