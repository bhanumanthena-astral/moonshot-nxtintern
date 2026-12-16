## Technical details
- `styles.css`: `--card` becomes opaque white; add `--card-border` (grey-blue, about 88% lightness) used by `bg-card`; deepen `--shadow-soft`; drop the card backdrop-blur rule; darken `--background`/gradient base slightly and `--muted-foreground` to at least 4.5:1 on white.
- `FollowUps.tsx`: rows with `divide-y` grouped as "To answer" and "In progress", sorted by unanswered then deadline; limit to 4 (2 on phone); remove the inner scroll; tab labels with counts.
- Reuse the column full-screen overlay pattern (`?followups=1` search param, X/Esc/Back) to show every follow-up in a grid with the same tabs.
- Check laptop and phone in the browser.
