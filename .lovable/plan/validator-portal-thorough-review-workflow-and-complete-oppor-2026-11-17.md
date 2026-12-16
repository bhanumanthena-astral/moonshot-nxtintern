# Validator Portal: thorough review workflow and complete opportunity details

## Goal
Validators check every scraped opportunity before students see it, capture every detail the student opportunity page shows, and work in a calm, clean screen that looks like the Student Portal.

## 1. Review queue (home of the portal)
- Five tappable count cards across the top, like Student Home: **To review**, **Closing in 48h**, **Possible duplicates**, **Low confidence**, **Missing details**. Tapping one filters the list.
- Tabs: To review, Needs fixing (saved drafts), Approved, Rejected, Sent back.
- Card list instead of a plain table: title, organiser, category chip, deadline in words (IST), source, scraped time, confidence ring, completeness bar ("8 of 12 details"), and flags (Duplicate?, Updated listing, Missing pay, Expired).
- Search plus filters for category, source and confidence; sort by deadline, confidence or newest.
- Select several items to **approve all ready ones** or **reject with one reason**.
- "Start reviewing" button that opens the most urgent item and moves to the next one after each decision.

## 2. Check screen (one item)
Three parts, side by side on laptop and stacked with a sticky action bar on phone:
- **Source**: original scraped text with the detected values highlighted, link to the original page, and a "what changed" view for updated listings.
- **Details form, in sections** matching the student opportunity page:
  - Basics: title, organiser, category, about/description, tags/interests
  - Where and when: mode, location, international, opens on, deadline (IST), duration, event/contest dates
  - Pay and prizes: stipend or prize, amount type (per month / one-time / unpaid)
  - Who can apply: years, branches, team size, other eligibility notes
  - How to apply: steps, apply link (with a "check link" action), required documents, application fee
- **Checklist panel**: required items (title, organiser, deadline in future, working apply link, category) block posting; recommended items (pay, description, eligibility, steps) show as warnings. Includes taxonomy fix suggestions with "Apply", a duplicate comparison side by side (keep new / keep existing / merge), and a **student preview** showing exactly how the card and page will look.
- Action bar: Save draft, Send back to tech (with reason), Reject (reason list + note), Approve and post. Keyboard shortcuts on laptop (A approve, R reject, J/K next/previous).

## 3. Activity and metrics
- My reviews today/this week, approve vs reject rate, average time per item, top reject reasons, and a recent decision history with undo for the last decision.

## 4. Look and feel
- Same visual style as the Student Portal: dotted light background, soft rounded cards, navy text, teal for good/selected, coral only for urgent deadlines, Bricolage Grotesque headings, deadline wording in plain words.
- Consistent page width with the top bar; works on phone with no sideways scrolling.

## Connections to other portals
- Approved items appear in Student Explore/Home with all the new details filled on the opportunity page.
- Every decision is written to the Super Admin audit log; "Sent back" items show on the Super Admin Sources page.
- Scheduler "Run now" in Super Admin keeps adding items to this queue.

## Technical details
- Extend `Parsed` in `src/lib/seed.ts` with optional fields (description, howToApply steps, opensAt, duration, payType, teamSize, documents, fee, interests, eventDates); enrich seed queue items.
- `toOpportunity` in `src/lib/live-opps.ts` maps the new fields so student pages show them.
- New pure `src/lib/review.ts`: completeness score, required vs recommended checks, queue filters/sorts, flags, duplicate diff; extend `validate()` accordingly. Add tests for blocking rules and completeness.
- Queue status adds `draft` and `sent-back`; `validatorActions` gains bulk approve/reject, send back, undo.
- Rebuild `validator.index.tsx`, `validator.$id.tsx`, `validator.metrics.tsx`; shared bits in `validator-bits.tsx`.
- Record the review-rules module in `AGENTS.md`. Verify in browser at phone and laptop: approve an item, then see it on the student opportunity page with full details.
