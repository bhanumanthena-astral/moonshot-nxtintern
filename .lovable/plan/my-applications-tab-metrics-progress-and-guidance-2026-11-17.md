# "My Applications" tab: metrics, progress and guidance

## 1. Rename the tab
- "Saved" becomes **"Applications"** (bookmark icon becomes a briefcase-check icon) in the top menu on laptop and bottom bar on phone. Address moves to /applications; old /saved links forward there.
- Count badge on the tab shows items that need an update from you.

## 2. Top: your numbers at a glance
A row of four glass tiles (tap one to filter the list below):
- **Saved** (not applied yet)
- **Applied**
- **In progress** (shortlisted / interview)
- **Offers** (gold, with total stipend/prize value won)
Below them, a slim **progress line**: Saved -> Applied -> Shortlisted -> Interview -> Offer, with counts at each step, so the student sees their funnel.

## 3. "What to do next" guidance card
One cream card with up to three short, specific nudges, worked out from their saved items, for example:
- "2 saved items close in 48 hours. Apply now." (coral, the only urgent use)
- "You applied to Microsoft Engage 9 days ago. Any news?" with quick status buttons
- "You save a lot but apply to few. Pick one to finish today."
- When all is done: "You are all caught up" in teal.

## 4. The board of your cards
Three columns on laptop, swipeable tabs on phone (same style as Home):
- **To apply**: saved, not applied, sorted by closing date; closed ones greyed at the bottom.
- **Applied, waiting**: each card shows days since applying and a one-tap status menu (Shortlisted, Interview, Offer, Rejected).
- **Moving forward / Done**: shortlisted, interview, offers on top; rejected folded away under "Show 3 past".
Each card shows a small 4-dot progress line of where it stands. Changing a status moves the card with a smooth slide and shows Undo.

## 5. Following
Kept as a small "Companies you follow" strip at the bottom with their open count, instead of a separate tab.

## Technical details
- Rename route `saved.tsx` -> `applications.tsx`; add `saved.tsx` redirect; update `STUDENT_TABS` in StudentNav.tsx and any `/saved` links.
- New pure helpers in `src/lib/data.ts`: `applicationStats(saved, appStatus)`, `applicationGroups(...)`, `nextSteps(...)` with tests for counts, grouping and nudge rules.
- New components: `AppStatsTiles`, `AppFunnel`, `NextSteps`, `ApplicationsBoard` (reuse OpportunityCard + status dropdown pattern from FollowUps).
- Store unchanged except recording `statusAt` timestamps per item for "days since applied".
- All text 14px or larger for essential info, per the design book.
