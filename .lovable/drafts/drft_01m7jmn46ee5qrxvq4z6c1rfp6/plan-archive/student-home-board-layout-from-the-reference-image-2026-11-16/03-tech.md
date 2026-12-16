## Technical details
- New `ProfileCard.tsx` (completion from student fields: name/college/branch/year, interests, `resumeName`, mobile+digest) and `InfoSpace.tsx` (slides reuse CardStack swipe logic; streak from a new `visitDays` list in store.ts).
- New `TimeframeBoard.tsx`: columns built from `dashboardSections` (picks→Recommended, today, week, nextWeek, later+soon+always→Later); compact variant prop on `OpportunityCard`.
- `ApplyCheckIn` gets a `floating` variant. Profile page gains a simple resume file picker (stores file name only, browser-local) and `?step=` anchor.
- Colours: add `--navy-deep` and column header tokens in styles.css; update the design memory with the board layout rule and AGENTS.md section rule.
