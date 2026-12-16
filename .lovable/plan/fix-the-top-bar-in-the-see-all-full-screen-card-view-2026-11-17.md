# Fix the top bar in the "See all" full-screen card view

## Problem
When you open "See all 23" for Next week, the main top bar (logo, tabs, Student Portal, bell) stays on top of the full-screen view. It covers the view's own coloured title bar, which holds the "Next week" title, the count and the close (X) button. The colour shows through the frosted top bar, and the close button is hidden.

## Fix
- Show the full-screen view above everything else on the page, so its own title bar sits at the very top: "Next week · 23" on the left and a visible close (X) button on the right.
- Keep that title bar fixed while you scroll through the cards.
- Line the title bar up with the cards so the edges match. The cards keep their 4/3/2/1-per-row layout.
- Closing with X or Esc returns you to Home with the main top bar back as normal.
- Do the same for every column's "See all" (This week, Next week, Later and the rest), not only Next week.

## Check
- Open "See all" for each column on a laptop and a phone. Confirm the title and close button are visible, nothing overlaps, closing works, and the page doesn't scroll sideways.

## Technical details
- In `src/components/TimeframeBoard.tsx`, render the expanded dialog through `createPortal(..., document.body)` and raise it to `z-[60]`, so it isn't trapped below the sticky `z-40` header by a parent stacking context.
- Constrain the sticky title bar's inner row to the same `max-w-[1600px]` container as the grid.
