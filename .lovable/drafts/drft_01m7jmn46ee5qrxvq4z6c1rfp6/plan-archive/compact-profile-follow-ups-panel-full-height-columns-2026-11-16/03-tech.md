## Technical details
- `ProfileCard`: show `steps[active]` only, dots for steps; drop tip footer.
- New `FollowUps.tsx` replacing `InfoSpace` and `ApplyCheckIn floating` on Home; uses `saved`, `savedAt`, `appStatus` and `actions.setStatus` (extend status values with shortlisted/interview/offer/rejected in store.ts).
- Home layout: `lg:h-[calc(100dvh-header)]` grid; aside flex column with FollowUps `flex-1 min-h-0 overflow-y-auto`; board columns `flex-1 min-w-[220px]` with `min-h-0 overflow-y-auto` filling remaining height; right padding to clear the notice strip.
- Phone: `TimeframeBoard` uses `snap-x snap-mandatory` horizontal scroller of full-width columns; tab pills sync via IntersectionObserver.
- Verify with Playwright at 1322x812 and 393x852.
