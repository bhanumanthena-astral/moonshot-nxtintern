# Tighter notice carousel on Home

Make the open notice carousel about half its current height (roughly 56px on laptop instead of about 175px), on one neat row.

## New layout (laptop)
```text
[icon] Internships · Microsoft Engage is open — 2nd and 3rd year CSE... View ›   ‹ ••━•• › 2/5  – ✕
```
- One row: small kind icon (28px), kind chip, title in bold, short text cut to one line, "View ›" link.
- The dots, arrows and "2/5" counter move into the same row on the right; no separate bottom strip.
- Minimise and close become small, quiet icons at the far right.
- A thin progress line along the bottom edge fills over the 5 seconds (replaces the long filling dot); dots stay small and equal.
- Urgent notices get a soft coral tint and coral icon; the others stay white with teal.
- "2 days ago" moves to a tooltip to save space.

## Phone
- Two compact lines: line 1 = icon, kind chip, title (cut to one line), – and ✕; line 2 = short text cut to one line, with dots and "2/5" on the right. Swipe still works.

## Unchanged
- 5-second roll, looping, tap a dot to jump, pause on hover/touch, minimised bar, close + "Show notices" link, remembered choice.

## Technical
- Only the `NoticeCarousel` markup in src/components/NoticeBoard.tsx changes; rules in src/lib/notice-carousel.ts stay the same.
