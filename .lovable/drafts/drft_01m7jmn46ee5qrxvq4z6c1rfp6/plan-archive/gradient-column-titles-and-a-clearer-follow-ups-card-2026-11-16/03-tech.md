## Technical details
- `styles.css`: add `@utility` gradients `bg-col-picks`, `bg-col-today`, `bg-col-week`, `bg-col-next`, `bg-col-later` from existing tokens; `TimeframeBoard` `Head` and phone tabs use them, with a `bg-primary-foreground/20` count bubble.
- `FollowUps.tsx`: two-line card layout (title wraps with `line-clamp-2`, company and deadline below), stage stepper buttons with Rejected in a DropdownMenu, left status accent bar, All/To answer/Applied filter chips.
- Update the design memory: column titles use full gradients per column.
