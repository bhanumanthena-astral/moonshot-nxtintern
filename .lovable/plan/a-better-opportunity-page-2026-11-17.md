# A better opportunity page

Redesign each internship/hackathon page as a clear, scannable template. Same data as today, presented better. Follows the design book: navy text, teal for positive states, gold for prizes, coral only for Apply and real urgency, deadlines in words (IST), nothing essential under 14px.

## Layout (laptop: two columns, phone: one column)

```text
+-----------------------------------------------------------+
| < Back                                      Save  Share   |
+-----------------------------------------------------------+
| HERO                                                      |
| [Logo]  Internship · New                                  |
|         Software Engineering Intern                       |
|         Google · google.com           [Follow]            |
|  [Rs 80k/month]  [Hybrid · Bengaluru]  [4 days left]      |
+-------------------------------------+---------------------+
| AT A GLANCE (4 tiles)               | APPLY CARD (sticky) |
|  Deadline | Stipend | Mode | Who    |  4 days left        |
+-------------------------------------+  Fri 20 Nov, 11:59PM|
| Tabs/anchors: About · Eligibility · |  [ Apply on ... ]   |
|               How to apply · Dates  |  Opens organiser's  |
|                                     |  site in a new tab  |
| About         (short paragraph)     |  Your status: Saved |
| Eligibility   checklist with ticks  |  [I applied]        |
|   - Year 2 or 3  (you match)        +---------------------+
|   - CSE, ECE     (you match)        | ORGANISER           |
| How to apply  numbered steps        |  logo, other open   |
| Key dates     small timeline        |  roles from them    |
|   Opens -> Closes -> (Results)      +---------------------+
| Checked by NextIntern team          | SIMILAR (3 cards)   |
+-------------------------------------+---------------------+
```

## Sections
1. **Hero**: logo, type chip, New tag, title, organiser and domain, Follow button, three chips (money in gold if a prize, mode/location, deadline in words; coral only when today/tomorrow).
2. **At a glance**: four tiles with icons — Deadline, Stipend/Prize, Where, Who can apply.
3. **"You're eligible" check**: eligibility shown as a checklist that ticks the student's year and branch in teal; shows a calm note if they don't match.
4. **How to apply**: split into numbered steps.
5. **Key dates timeline**: Opens, Closes (and "Opening soon" state), with today marked.
6. **Apply card**: on laptop a sticky right card; on phone the bottom Apply bar (fixed so it no longer covers text). Shows status (Saved / Applied) and an "I applied" button after visiting. Closed or Opening soon shows a grey message plus Save instead of Apply.
7. **More from this organiser** and **Similar opportunities** (same type or interests, max 3 small cards).
8. Trust line: "Checked by the NextIntern team".

## Technical details
- Rewrite `src/routes/opportunities.$id.tsx` with small local sections; reuse `OrgAvatar`, `PrizeChip`, `SaveButton`, `applyAndLog`, `deadlineLabel`, `eligibilityLabel`, `destination`, store `appStatus`/`setStatus`.
- Add helpers in `src/lib/data.ts`: `similarOpportunities(o, n)`, `moreFromOrg(o)`, `splitSteps(text)`, `eligibilityMatch(o, profile)`; add tests for similar (excludes self, closed) and eligibility match.
- Fix bottom-bar overlap with matching bottom padding; text 14px minimum on this page.
