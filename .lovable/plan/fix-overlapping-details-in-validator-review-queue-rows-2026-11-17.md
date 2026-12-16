# Fix overlapping details in Validator review queue rows

## Problem
On laptop, each queue row splits into fixed columns. The deadline label ("Closes tomorrow · Thu 19 Nov") is wider than its column, so it spills over the "Details 12 of 12" bar.

## Fix
- Give the deadline column room to fit the full label (flexible width instead of a fixed narrow one), and let the title column shrink first.
- Keep the deadline chip on one line; if space is truly tight, shorten it gracefully (trim the end with "…") instead of overlapping.
- Keep a clear gap between deadline, details bar and confidence ring.
- On medium laptop widths where all three can't fit beside the title, drop the deadline + details bar onto a second line under the title rather than squeezing.

## Check
- View the queue at 1280px, 1326px and 1440px wide plus phone width; confirm no row has overlapping text and nothing scrolls sideways.

## Technical details
- `src/routes/validator.index.tsx` row grid: change `lg:grid-cols-[auto_minmax(0,1fr)_15.5rem_9rem_auto]` to `xl:grid-cols-[auto_minmax(0,1fr)_auto_9rem_auto]` (stacked layout below xl), add `min-w-0` / `whitespace-nowrap` on the deadline cell.
- `DeadlineChip`: add `max-w-full truncate` so it never paints outside its cell.
