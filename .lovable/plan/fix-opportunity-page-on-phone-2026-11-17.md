# Fix opportunity page on phone

## What is wrong (measured at 393px)
- The page is 405px wide on a 393px screen, so it scrolls sideways and the right-hand cards (Stipend, Who can apply, the section menu, the About card, the Apply side card) get cut off at the edge.
- The cause: the main two-part area has no fixed column on phone, so the swipeable section menu (About, Eligibility, How to apply...) stretches it wider than the screen.
- The Apply bar at the bottom sits on top of the tab bar, and its "Opens in a new tab" line runs into it.

## Fixes
1. Lock the content area to the screen width on phone, so every card lines up with the same left and right margins as the top card and nothing scrolls sideways.
2. Keep the section menu swiping inside its own pill instead of pushing the page wider.
3. Hero: put Follow on its own row under the organiser name so it doesn't wrap awkwardly; keep the chips aligned.
4. Apply bar: lift it to sit just above the tab bar, with a little gap, and shorten the helper line to "Opens ted.com in a new tab" so it fits on one line.
5. Add bottom space so the last section isn't hidden behind the Apply bar and tab bar.
6. Check at 360px and 393px for no sideways scroll, and on laptop that nothing changed.

## Technical details
- `src/routes/opportunities.$id.tsx`: grid `grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px]`, `min-w-0` on aside; nav drop `-mx-1`, add `max-w-full`.
- Fixed Apply bar `bottom` = tab bar height + safe area (~5.5rem), raise page `pb`.
- Add `overflow-x-clip` safety on the page wrapper.
