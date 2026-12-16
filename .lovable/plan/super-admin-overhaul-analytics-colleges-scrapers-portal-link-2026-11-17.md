# Super Admin overhaul: analytics, colleges, scrapers, portal links

This stays a working demo: sample data saved in the browser. Everything is wired so the backend can replace it later.

## What I found
- **Platform analytics:** Fixed to "last 30 days" with no date choice. The "7,050 students" figure is hard-coded, and nothing reflects real student activity in the Student Portal.
- **Colleges:** Only name, city, domain and plan. There's no student email list and no coupon codes, and sign-up guesses the college from the email.
- **Sources and Scheduler:** Sources are plain URLs. There's no way to pick a scraper type (Perplexity, Gemini, Python), no model or key setup, and "Run now" only shows a toast. Auto-close rules can only be switched on or off.
- **Manual entry and Validator approvals:** These don't reach the Student Portal's opportunity list.

## 1. Platform analytics
- A date-range picker at the top: Last 7 days, 30 days, 60 days, 90 days, 6 months, 12 months, plus a custom range. Every number and chart updates to match.
- Each number card shows a change versus the previous period of the same length, for example "+12% vs previous 30 days".
- Number cards: Students, New sign-ups, Active students, Apply clicks, Opportunities posted, Awaiting validation, Auto-closed.
- Charts: sign-ups and Apply clicks over time (daily, switching to weekly for ranges longer than 90 days), posted versus closed, the top opportunities, a per-college table (students, active, clicks, coupon redemptions), and a category mix.
- A college filter ("All colleges" or one college) and Export CSV.
- Real activity from the Student Portal (sign-ups, saves, applies, status changes) is added on top of the sample history, so you can watch it move.

## 2. Colleges, with a detail page per college
The Colleges list gets search and a "Students" and "Codes" count. Clicking a college opens a page with tabs:
- **Overview:** Details (name, city, state, email domain, plan, pilot dates, logo initials), switching the college on or off, and its institution admins (linked to Accounts).
- **Student emails:** Paste emails or upload a CSV. They're checked for duplicates and bad formats, with a preview before importing. The list shows each email's status (Invited, Joined, Not joined yet), plus search and remove. A student signing up with a listed email is tagged to that college automatically.
- **Coupon codes:** Generate a code (for example SRMAP-7KQ2) with optional usage limit, expiry date, batch or year label, and note. You can copy, pause or delete it, and see the number of redemptions and who redeemed it.
- **Activity:** That college's numbers, using the same date ranges.

## 3. Student Portal connection
- Sign-up step 2 adds "Have a college code?" A valid code tags the student to that college and shows its name with a tick. A wrong, expired or used-up code shows a clear message.
- Order of tagging: listed email first, then code, then email-domain match, otherwise "Independent".
- My Story shows the tagged college, with a way to add a code later from Profile and settings.
- Opportunities added through Manual entry, or approved in the Validator Portal, appear in Student Explore and Home. Auto-closed items show as Closed.
- The SRM AP Institution Portal reads the same college record: student counts come from tagged students and imported emails.

## 4. Sources and scrapers (setup for later backend)
- Each source has a **Scraper type**:
  - **AI search:** Perplexity, Gemini, OpenAI, or "Other model". You pick the model, a search prompt and recency.
  - **Python scraper:** Pick the start URL, page selectors or the item-link pattern, page limit and whether JavaScript rendering is needed.
  - **RSS/API feed.**
- A new **Scraper engines** tab is where you set up each engine once: name, kind, model list, key status ("Key not added", stored later on the server, never in the browser), daily request limit and timeout. It has an "Add engine" option so new models can be plugged in.
- Each source also gets category and tag defaults, a trust level (send to the validator queue or auto-post) and a dedupe rule.
- "Run now" simulates a run: it adds a run log with items found, new, duplicates and errors, and sends the new items into the Validator queue.
- Run logs gain filters (source, engine, status, date) and a detail drawer for each run.

## 5. Scheduler and auto-close
- **Schedules:** Create, edit and delete them. Each has a name, the sources it covers, its engine, how often it runs (every N hours, daily at a time, weekly on a day), a quiet window, and a retry policy (attempts and wait). Each shows last and next run, run history and a pause switch.
- **Auto-close rules:** Each rule can be edited, for example: close at deadline (with a grace period), close on a dead link after N failed checks, close when the posting page says "closed", and close after X days with no deadline. Each has "Preview what would close now" and "Run now", which really closes matching items and logs it to the Audit log.

## 6. Other tabs
- **Accounts:** Add, edit and deactivate validators and institution admins. Institution admins link to a college. Includes a "Reset password" action (simulated).
- **Manual entry:** The form matches the student fields (type, mode, location, years, branches, stipend or prize, deadline with time, apply link, eligibility). It has a live preview and publishes to the Student Portal.
- **Notice board and Digests:** Choose an audience (all students or a specific college) and see a preview of how it looks to students.
- **Audit log:** Every new action is logged, with filters by person, action and date range.

## Technical details
- `src/lib/seed.ts`: generate 365 days of `PLATFORM_DAILY` seed data. `College` gains `pilotStart`/`pilotEnd`. Add `Roster` and `Coupon` types and seeds, plus `Engine` types and seeds. `Source` gains `engine`, `config` and `trust`. `Schedule` gains `sourceIds`, `engineId`, `kind` and `retry`. Add rule params to `AutoCloseRule`.
- New stores in `src/lib/demo-stores.ts`: `rosterStore`, `couponsStore`, `enginesStore`, `runLogsStore`, `liveOppsStore` (manual entries plus validator approvals).
- New `src/lib/analytics.ts`: `rangeFor(preset)`, `series(range, collegeId)`, `kpis(range)`, `delta(...)`. It merges the seed data with student-store events.
- New `src/lib/college-tagging.ts`: `redeemCoupon(code, email)` and `resolveCollege(email, code?)`, used by `login.tsx`.
- `src/lib/data.ts` exports `allOpportunities()`, which merges `OPPORTUNITIES` with `liveOppsStore` and applies auto-close. The Student screens use it.
- New route `src/routes/admin.colleges.$id.tsx`, and a new `admin.engines.tsx` added to the Super Admin navigation.
- Tests: range math (30, 60 and 180 days, previous period), coupon rules (limit, expiry, paused, case-insensitive), tagging order, and auto-close rule outcomes.
- Record in AGENTS.md: college tagging lives only in `college-tagging.ts`, analytics only in `analytics.ts`, and scraper engines are config only, with keys server-side later.
