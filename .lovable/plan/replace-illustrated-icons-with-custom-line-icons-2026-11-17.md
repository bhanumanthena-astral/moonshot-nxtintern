# Replace illustrated icons with custom line icons

## What changes
- Drop the colourful illustrated icon pack on the Applications page.
- Go back to thin line drawings like before, but with icons drawn just for this app, not the stock ones. No sparkle stars and no bullseye.
- One consistent style: 24px grid, 1.75 stroke, round ends, no fill. They pick up the colour of their tile (teal, navy, gold, coral).

## Stage icons (the five tiles)
- Saved: a bookmark with a small fold line
- Applied: a paper sheet sliding into an envelope
- Shortlist: a short list of three lines, the top one ticked
- Interview: two speech bubbles overlapping
- Offer: a handshake-style ribbon badge (circle with two tails)

## Card and column icons
- Closing soon: hourglass
- Interview prep: notebook with pencil
- Waiting on news: envelope with a small clock
- Plan this week: calendar with three dots
- Offer celebration: same badge as Offer
- Try similar: two arrows forking
- Empty or explore: compass outline
- Moving forward column: three steps going up with a small flag
- To apply / Applied waiting columns: reuse Saved and Applied icons

## Technical details
- Rewrite `src/components/AppIcon.tsx` to render inline SVGs (stroke="currentColor") keyed by the same names, so `applications.tsx` call sites keep working; icon tiles switch to a soft tinted background with coloured stroke.
- Delete the PNGs in `src/assets/icons/`.
- Check on laptop and phone with the sample student.
