# Richer journey stages and smarter "What to do next"

## 1. Top banner: five stage tiles only
Remove the three boxes (money still in play, active rounds, offers). The navy banner now holds five connected stage tiles: **Saved, Applied, Shortlist, Interview, Offer**, joined by a thin progress line.

Each tile shows:
- A large number (about 40px) with a short label and icon.
- One detail line, for example:
  - Saved: "2 close this week" (coral only when something closes within 48 hours)
  - Applied: "Waiting 6 days on average"
  - Shortlist: "1 new this week"
  - Interview: "Next: Microsoft Engage"
  - Offer: "₹80,000 won" in gold, or "Your first one is coming"
- A small conversion figure between tiles, for example "50% moved on".
- Empty stages look calm and faded. Offer turns gold once there is at least one.

**Clicking a tile** selects it (white outline, raised). The page scrolls down to a list headed "Interview · 1" that shows **every card in that stage**, with a "Show all stages" link to return to the full board. Shortlist and Interview are now separate, so the cards are filtered by exact stage. On a phone the five tiles become a row you swipe sideways.

## 2. "What to do next": new card design and clear rules
New look: no thick coloured side border. Each card is a clean white card with:
- A soft tinted area at the top holding the icon and a short heading ("Closes tomorrow", "Prep for interview").
- The opportunity name and organiser.
- A one-line reason ("You saved this 5 days ago and have not applied").
- One main button and an optional second action.
- A small "Step 1 of 3" order marker. Cards appear in order of importance.

**Rules, checked in priority order (up to 3 cards shown):**
1. **Closing within 48 hours, not applied yet.** "Finish applying" (coral, the only urgent use).
2. **Interview stage.** Prep checklist with 3 ticks you can tap (read the role, two project stories, one question to ask).
3. **Applied 7 or more days ago with no update.** "Any news?" with Shortlisted / Interview call / Not selected / Still waiting. Still waiting hides the card for 3 days.
4. **Shortlisted for 5 or more days.** "Did they schedule an interview?" with Yes / Not yet.
5. **Closing in 3 to 7 days, saved but not applied.** "Plan it this week", with the soonest one named.
6. **Offer received.** Celebrate it in gold and suggest following the company.
7. **Not selected recently.** Encouraging card showing 2 similar open opportunities.
8. **Saving a lot but applying to few** (4 or more open saved, fewer than half applied). "Pick one to finish today".
9. **Nothing saved yet.** "Find your first opportunity" button that goes to Search.

Rule 1 always comes first. Each opportunity appears in only one card. If no rule applies, a teal "You are all caught up" line shows instead.

## Technical details
- `src/lib/applications.ts`: add `stageDetails(items, appStatus, statusAt, now)` for counts, detail lines and conversion rates. Rewrite `nextSteps` to return the ranked rule list above (typed `Nudge` kinds with priority, de-duplicated by id). Add `snoozed` support through a new `nudgeSnooze` record in the store.
- `src/routes/applications.tsx`: replace `Metric` and the rail with a `StageTiles` component. The filter becomes an exact `AppStatus` stage. The filtered view renders a single grid list. Rewrite `RadarCard` without `border-l-4`.
- Update `src/test/applications.test.ts` with one test per rule priority, the 48-hour, 7-day and 5-day thresholds, snooze, and the stage counts.
- Essential text stays at 14px or larger, following the design book.
