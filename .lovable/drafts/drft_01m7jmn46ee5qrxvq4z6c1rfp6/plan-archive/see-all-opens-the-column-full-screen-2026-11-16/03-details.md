## Technical details
- `TimeframeBoard.tsx`: `ColList` slices to 6 and renders a "See all N" button when `items.length > 6`; remove the limit state.
- New `ColumnFullView` overlay (fixed, `z-50`, page-coloured background). The grow animation uses the View Transitions API: the column `Head` and the overlay header share `view-transition-name: col-<key>`, and the open/close state change runs in `document.startViewTransition`, falling back to a simple fade/scale where it isn't supported or the user prefers reduced motion.
- State lives in the Home route search params (`col` validated against the column keys) via `validateSearch`, so Back/X/Esc call `navigate({ search: { col: undefined } })`; body scroll is locked while it's open and focus moves to X.
- Grid: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`, reusing `MiniCard`.
- Check both laptop and phone in the browser: open, X, Esc, Back.
