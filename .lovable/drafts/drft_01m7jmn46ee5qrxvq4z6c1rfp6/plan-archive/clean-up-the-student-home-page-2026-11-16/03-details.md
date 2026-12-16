## 4. Dark cards become soft gradients
- The navy profile card becomes one smooth navy-to-teal gradient with no inner dark box. The step text sits straight on the gradient.
- Column titles change from solid dark bars to light tinted headers with a coloured dot and count, for example "• This week 4". Only "Closes today" keeps a coral tint, because it's real urgency.
- The dark "Applied" button in Follow ups becomes teal.

## Technical details
- `FollowUps.tsx`: replace `<select>` with a shadcn DropdownMenu on a status pill; header shows saved/applied counts.
- `index.tsx`: remove Focus pill, `showTypes` and eligibility line; `TypeChips` always visible in a header row with the Show-all Switch; drop `lg:h-[calc(...)]`/`overflow-hidden` so the page scrolls.
- `TimeframeBoard.tsx`: remove per-column overflow/max-h; per-column `limit` state (4, +6); headers `sticky top-16` with tinted bg via new tokens.
- `styles.css`: add `--gradient-hero` (navy to teal-deep) and column tint tokens; `ProfileCard` uses it. Update the design memory: no solid dark cards; columns use Show more, no inner scrolling.
