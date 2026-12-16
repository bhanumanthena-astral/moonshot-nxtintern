# Phone: compact stage steps + short tab names

## 1. Stage steps on phone (My Apps page)
Replace the side-scrolling big tiles (only 2 visible, rest hidden) with one compact navy card showing all five stages at once:
- A single row of five steps: Saved, Applied, Shortlist, Interview, Offer — each with its line icon, big number, and short label, joined by a thin progress line (filled teal up to the furthest stage reached).
- Tapping a step highlights it and filters the board below (same as today).
- Below the row, one line describing the selected stage (e.g. "2 waiting · 50% moved on") instead of repeating detail text in every tile.
- Laptop and tablet keep the current five rich tiles.

## 2. Short tab names
- Bottom bar (phone) and top menu use short labels: Home, Explore, My Apps, My Story.
- Page heading stays full ("My applications"); screen readers still hear the full name.
- Rule: any tab label longer than ~10 characters gets a short form.

## Technical details
- `STUDENT_TABS` gets a `short` field; nav renders `short`, `aria-label` keeps `label`.
- New phone-only `StageStrip` in `src/routes/applications.tsx` (`sm:hidden`), existing `StageTiles` becomes `hidden sm:block`.
