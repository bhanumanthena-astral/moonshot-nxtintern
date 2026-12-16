# Client demo data: live internships + realistic SRM analytics

## 1. Live internship roles (Student portal)
- Search the web for 25–35 internships and student programs that are open right now (Nov–Dec 2026), focused on India plus a few remote or international ones. Examples: big tech, Indian startups, banks and consulting firms, government and PSU programs, and current hackathons or contests.
- Each one gets its real company, title, location, mode, stipend (when the company publishes one), a believable deadline, eligibility, and the **exact live careers page** as the Apply link. Apply then opens that page in a new tab.
- Check that every Apply link loads (no 404s or dead pages). Any link that fails gets swapped for a working role.
- Keep a mix across Home columns (closing today, this week, this month, later), categories and study stages, so every Home section, Explore filter and the notice carousel has real content.
- Update the notices so they point to the new roles.

## 2. My Apps showcase
- Seed the demo student (Riya) with about 14 tracked roles across every stage: 4 Saved, 4 Applied (one stale for more than 7 days, so it triggers a check-in), 2 Shortlisted, 2 Interview (one this week), 1 Offer, 1 Not selected.
- Add believable dates and timelines so the stage tiles, the Momentum hero, Action Radar, "What to do next" cards and the board view all show real information.
- Fill in My Story to about 80% (real-looking resume, projects, skills, links) so the profile card and the Apply check look good. One small gap stays open so the "Next:" hint still shows.
- Add a "Reset demo" option (in Profile and settings) so you can bring the demo back to this state between runs.

## 3. Institution Admin: SRM
- Name: "SRM University AP" (current), or plain "SRM" if you prefer. Total registered students: **6,147** (not a round number). Use the same figure in the Super Admin college list so the two portals match.
- Realistic analytics that add up to that total: department and year breakdowns with uneven figures, an 8–12 week activity trend with ups and downs (an exam-week dip, a spike when big programs open), apply clicks by category, top companies, missed deadlines.
- Grow the Students list from 120 to about 400 rows with real-looking Indian names, srmap.edu.in emails, all departments and years, and every type of student: highly active and applying a lot, interview or offer stage, signed up but inactive, incomplete profile, at risk (missed deadlines), and before or after college. Overview totals are scaled to 6,147 and stay consistent with the list.
- Excel export, filters and per-student pages keep working on the bigger list.

## 4. Check
- Click Apply on a sample of roles to confirm the live pages open; go through Home, Explore, My Apps and the Institution Overview and Students pages on laptop and phone, and run the existing tests.

## Technical notes
- Opportunities are replaced in `OPPORTUNITIES` (src/lib/data.ts) with absolute deadlines in IST. Seed applications and story live in `src/lib/data.ts` and `src/lib/story.ts`, and "Reset demo" rewrites the localStorage stores.
- Institution: `INSTITUTION.students`, DEPT/YEAR/WEEKLY stats in src/lib/seed.ts. `seedStudents(..., ~400)` uses archetype weights and a name pool in src/lib/institution.ts. Overview percentages come from the sample, scaled to 6,147.
- Keep seeding deterministic (day-anchored) so server and browser render the same data.
