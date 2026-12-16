# College targeting, one Reject, and a sign-in status check

## 1. Super Admin: target manual postings
- **Batches per college:** each college page in Super Admin gets a "Batches" list (named groups like "CSE-A 2027", "MBA 2026"). Admins add, rename or remove them. The student email upload can include a batch column, so each listed student lands in their batch.
- **Manual posting form:** a new "Who sees this" block:
  - All students (default)
  - One college, then optionally one or more of that college's batches
- **Students:** a targeted posting shows only to students tagged to that college (and, if batches are picked, only those in the chosen batch). Scraped and validator-approved postings stay visible to everyone.
- **Admin list:** each manual posting shows a chip such as "SRM AP · CSE-A 2027" or "All students". The Institution portal's opportunity list shows postings targeted to its college.
- Sample batches are added for SRM AP so it can be tried straight away.

## 2. Validator: one Reject
- "Send back" is removed from the check screen, queue tabs and counts. One **Reject** button with clear reasons:
  - Wrong or untrusted source
  - Expired / deadline passed
  - Closed / no longer accepting
  - Duplicate of another listing
  - Not a student opportunity
  - Broken or missing apply link
  - Other (note required)
- Rejections for "Wrong or untrusted source" or "Broken or missing apply link" still show in Super Admin > Sources (tab renamed "Source issues"), so the tech team still sees scraper problems without a separate action.
- Older "Sent back" items in the sample data are shown as Rejected with their reason.

## 3. Student Home: sign-in status check
- Right after every sign-in (after the Home build-up), a dialog opens: **"Quick check: where are these?"**
- A short line explains why: "Updating your status is the most important step. It's how we personalise every other card and recommendation for you."
- It lists recent saved or applied cards with one-tap answers: Applied, Not yet, Shortlisted, Interview, Offer, Not selected.
- The close and "Go to Home" buttons appear only after 5 seconds, with a small countdown ring. Answering every card closes it right away.
- It doesn't show if there's nothing to update.
- **Follow ups card on Home:** a stronger look, with a coral "N to answer" badge and a bigger heading, kept at the top of the left column, plus the shimmer it already has.

## Technical details
- `College` gains `batches: string[]`; `RosterEntry` gains optional `batch`; `Student` gains optional `batch`, set by roster tagging in `college-join.ts`.
- `Parsed` / `Opportunity` gain optional `audience: { collegeId: string; batches: string[] }`. Filtering lives in one pure helper `visibleTo(o, student)` in `src/lib/live-opps.ts`, used by `useAllOpportunities()` for students. Admin and validator views stay unfiltered.
- `QueueStatus` drops `sent-back`, the store migrates on load, and `validatorActions.sendBack` is removed. `src/lib/review.ts` gets a shared `REJECT_REASONS` list.
- New `StatusCheckDialog`, armed by the same sign-in flag as the Home build-up (a second key, so the build-up and the check each play once).
- Tests: targeting (other college hidden, wrong batch hidden, no audience visible to all); reject reasons include expired/closed/wrong source; the status-check close is locked for 5s.
