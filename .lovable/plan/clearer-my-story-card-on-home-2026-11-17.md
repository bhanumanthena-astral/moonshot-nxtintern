# Clearer My Story card on Home

The row of small unlabeled bars confuses people. Replace it with something they can read right away.

## Change
- Remove the row of mini bars.
- In its place, show a short list of what's still missing, using plain words with a tick or empty circle:
  - e.g. "✓ Basics  ✓ Interests  ○ Resume  ○ Projects" (only the main sections, max 4, wrapping neatly on phone).
- Keep the 54% ring, the "Next: …" line and the Continue button as they are.
- Change the small heading to "My Story · 54% ready for auto-fill" so the ring and the list clearly belong together.
- Tapping a section name takes the student to that part of My Story.

## Technical details
- Edit only `src/components/ProfileCard.tsx`; reuse the existing section groups from the shared story helpers so the % and sections stay identical to My Story.
- Text at 14px; check laptop and phone.
