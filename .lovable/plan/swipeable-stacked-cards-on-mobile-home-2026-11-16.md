# Swipeable stacked cards on mobile Home

On phones (under 640 px), each Home section with more than one card shows a card stack instead of a vertical list. Tablet and laptop keep the current grid.

## Look
- Top card fully visible; the next two peek behind it, slightly smaller and offset downward (about 8 px and 16 px), with softer shadows, giving a layered deck.
- Smooth spring animation as cards move forward; top card tilts slightly while dragged.
- Below the stack: a small counter ("2 of 6") and dot indicators (teal for current, grey for others). No coral, keeping coral for Apply and urgency only.
- Sections with one card show the normal card. "Closing today" empty state is unchanged.

## Behaviour
- Swipe left: next card. Swipe right: previous card. Short drags snap back.
- Tapping a card still opens details; Save and Apply buttons still work (taps are not mistaken for swipes).
- At the last card, a final "See all N" tile opens the full list for that section (same as today's See all).
- Keyboard and screen readers: stack is labelled ("Closing this week, card 2 of 6"); left/right arrow keys move cards; dots are buttons.
- Respects reduced-motion settings (instant change, no tilt).

## Technical details
- New `src/components/CardStack.tsx` using pointer events and CSS transforms (no new library); renders up to 3 cards at a time for performance.
- `src/routes/index.tsx`: on mobile use CardStack per section (via `useIsMobile`-style 640 px check, CSS-hidden fallback to avoid hydration flash: render stack in `sm:hidden` wrapper and grid in `hidden sm:grid`).
- Stack shows all section items (not capped at 4); "See all" tile expands the section into the regular list.
- Verify with Playwright at 393x852: swipe, snap back, tap-through, Apply still clickable.
