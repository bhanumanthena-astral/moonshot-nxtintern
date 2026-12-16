# Compact profile, follow-ups panel, full-height columns

## 1. Compact profile card (step by step)
- Keep the greeting, percentage and ring, but show only the **current next step** as one row: "Step 2 of 4 · Interests" with a short reason and a "Continue" button.
- Four small progress dots under it (done = teal). Tapping a dot shows that step. When all are done, the card shrinks to saved/applied counts.
- The tip strip at the bottom is removed (the step reason replaces it), so the card is roughly half its current height.

## 2. Follow-ups panel under the profile card
- Replaces the swipeable info card and the floating "Did you apply?" bar (both removed).
- Title "Follow ups" with a count. Lists cards saved or applied in the last 7 days, one compact row each: logo initials, title, worded deadline, and a status control.
  - Saved, no answer yet: "Applied" / "Not yet" buttons.
  - Applied: status pill (Applied, Shortlisted, Interview, Offer, Rejected) changeable from a small menu.
- The list scrolls inside the panel; it fills the remaining height of the left column. Undo toast after every change.
- Empty state: "Nothing to follow up. Save a card to track it here."

## 3. Alignment and full-height columns
- Left column and board share the same top line and the board fills the screen down to the bottom edge (no cut-off at 640 px). Each column scrolls on its own; the page itself does not scroll past the board on laptop.
- All five columns fit the width: equal widths that shrink to fit, sideways scroll only below about 1200 px, with the last column not clipped by the notice strip.
- Consistent 16 px gaps, column headers and filter tiles share the same left/right edges.

## 4. Phone: swipeable columns
- Columns become full-width pages you swipe sideways between (snap), with the coloured header on each and dots/tab pills on top that follow the swipe.
- Inside a column, cards scroll vertically (replaces the card stack on Home).
- The profile strip and follow-ups sit above the columns; follow-ups shows the top 2 with "See all".
