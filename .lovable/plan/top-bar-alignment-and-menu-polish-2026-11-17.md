# Top bar alignment and menu polish

## Problem
- The top bar content is capped at a narrower width than the page below (Student Home stretches up to 1600px), so the logo and avatar sit inset from the cards on wide screens.
- Menu tabs have uneven icon/text spacing and the active pill looks heavier than the rest; the portal switcher, bell and avatar have different heights.

## Changes
1. **One shared page width** for the top bar and every portal's content, so the logo lines up with the left edge of the first card and the avatar with the right edge — on phone, laptop and wide screens, in all four portals.
2. **Three-zone top bar**: logo on the left, tabs centred in the middle, portal switcher + bell + avatar on the right. Tabs stay centred regardless of right-side width.
3. **Cleaner tabs**: same height (40px) for every tab, consistent icon size and gap, a soft segmented track behind them, active tab as a teal pill with subtle underline-free look, gentle hover.
4. **Matching right-side controls**: switcher, bell and avatar all 40px tall and vertically centred; switcher shows short name on smaller laptops ("Student") and full name on wide screens.
5. **Phone/tablet**: logo left, controls right, no overflow; tabs stay in the bottom bar.

## Technical details
- Add a `--page-max` width token / `page-container` utility in `src/styles.css`; use it in `AppHeader`, `PortalShell`, and Student routes' outer wrappers (replace `max-w-7xl` / `max-w-[1600px]` mix).
- Header becomes `grid grid-cols-[1fr_auto_1fr]` on `lg`, flex below.
- Verify with screenshots at 390, 1024, 1326, 1920 on Student, Validator, Institution, Admin.
