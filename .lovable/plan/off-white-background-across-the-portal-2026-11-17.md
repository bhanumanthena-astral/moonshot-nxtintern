# Off-white background across the portal

## What you'll see
- The coloured gradient behind every page is replaced by a plain, warm off-white (a soft paper tone).
- Cards, header, filter tiles, notice board and bottom bar keep their frosted-glass look, now sitting on the off-white.
- Applies to all four portals. Visual only; nothing else changes. Easy to switch back to the gradient if you prefer it.

## Technical details
- src/styles.css: set `--canvas` to a warm off-white (about oklch(0.975 0.008 85)) and make `bg-app-gradient` use only that colour (drop the radial glows); keep the old gradient lines commented for quick revert.
- Check Home, Applications and Super Admin on laptop and phone with screenshots.
