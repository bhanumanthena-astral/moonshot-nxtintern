# Smaller section chips on the Home My Story card

Make the six section chips (Personal, Interests, Education, Projects and skills, Links, Documents) more compact so they take about two rows instead of three.

- Chip height 28px -> 24px, side padding trimmed, gap between chips tightened.
- Label text 14px -> 12px; tick/circle icons shrunk to match.
- Rename "Projects and skills" chip to "Projects" to save width (the My Story page keeps its full section name).
- Slightly reduce spacing above/below the chip row.

Note: the design book says nothing essential under 14px. These chips are shortcuts (the % ring and "Next:" line carry the essential info), so 12px is used here — say if you'd rather keep 14px and only tighten padding.

## Technical
Only `src/components/ProfileCard.tsx` (chip classes `h-6 px-2 text-xs gap-1`, icons `h-3 w-3`, list `gap-1`, short label map).
