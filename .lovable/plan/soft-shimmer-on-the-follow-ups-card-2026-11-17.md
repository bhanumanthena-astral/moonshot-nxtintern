# Soft shimmer on the Follow ups card

## What you'll see
- When you open Home, a thin, soft teal light travels around the Follow ups card's border **twice** (about 1.5 seconds per lap), then fades and stops. The card then looks the same as now.
- It plays once each time you come to Home, not while you scroll or tap around on the page.
- It works on laptop and phone. If someone has "reduce motion" turned on in their device settings, the light doesn't play.
- It is subtle: thin, semi-transparent teal (no coral), so it draws attention without looking like a warning.

## Technical details
- `src/styles.css`: add `@property --shimmer-angle` and a `@utility shimmer-border` that uses a `::before` pseudo element with a `conic-gradient` (transparent → teal at about 60% → transparent) and a mask so only a 1.5px ring shows. Animate the angle from 0 to 360deg, 1.5s, 2 iterations, then fade opacity to 0. Wrapped in `prefers-reduced-motion: no-preference`.
- `FollowUps.tsx`: add `relative shimmer-border` to the section. It mounts fresh on each visit to Home, so the animation replays.
- Check in the browser on laptop and phone.
