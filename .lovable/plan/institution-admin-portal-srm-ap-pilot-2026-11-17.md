# Institution Admin Portal (SRM AP pilot)

Turn the single Institution page into a full portal with its own tabs, a Students tab with per-student metrics and Excel export, and live links to the Student, Super Admin and Validator portals.

## Portal structure (same side-menu shell as Validator and Super Admin)
- **Overview** - analytics (INS-01, 02, 04, 05) with date range picker (7/30/60/90 days, 6/12 months, custom) and department/year filters; every number changes with the range and shows change vs previous period.
- **Students** (new) - every SRM AP student with their metrics.
- **Student detail** (new) - one student's page.
- **Opportunities** - "Don't miss this" + missed opportunities (INS-06), opening the real student opportunity page.
- **Apply clicks log** (INS-03) - search, filters, Excel export; student names link to their detail page.
- **Notices** - post notices to SRM AP students only; they appear on those students' Home notice board and in Super Admin Notices.
- **Setup** - student email list and sign-up codes (read-only, managed by Super Admin), with a link to the Super Admin college page.

## Students tab
- Seeded ~120 realistic SRM AP students (name, email, roll no, department, year, joined how: email list / code / domain, last active, streak, profile completion %) plus any real students who signed up in this browser tagged to SRM AP.
- Per-student metrics: saved, applied, shortlisted, interviews, offers, Apply clicks, response rate, last active, profile completion, status (Active / At risk / Inactive).
- Search by name, email or roll no; filters for department, year, status, joined via, "has offer", "no applications"; sort by any column; pagination; quick summary tiles that also filter.
- Select rows or all filtered results and **Export to Excel (.xlsx)** with two sheets: Students and Summary.
- Detail page: profile and My Story summary, stage funnel, application list with status (each opens the opportunity), click/activity timeline, and a "Send notice" shortcut.

## Connections (no missing links)
- The demo student you use in the Student Portal appears in the Students list when tagged to SRM AP; their saves, applies and status changes show up live.
- Super Admin college page gets an "Open institution portal" link; roster and codes edited there update the Setup tab.
- Live opportunities count and mix come from the same feed students see (including manual entries and validator approvals; auto-closed ones count as missed).
- Institution admins listed in Super Admin Accounts are shown in Setup.

## Testing
- Unit tests for student metrics, status rules, filtering/sorting and export rows.
- Browser run: change range, filter/sort/search students, export Excel and open the file, open a student, post a notice and see it on the Student Home, change a status in Student Portal and see it reflected; check phone width.

## Technical details
- Routes: `institution.tsx` becomes a layout (PortalShell + Outlet); new `institution.index.tsx`, `institution.students.tsx`, `institution.students_.$id.tsx`, `institution.opportunities.tsx`, `institution.clicks.tsx`, `institution.notices.tsx`, `institution.setup.tsx`.
- New `src/lib/institution.ts` (pure metrics/status/filter/sort) with tests; seed students in `seed.ts`; reuse `analytics.ts` ranges.
- Excel via SheetJS (`xlsx`) generated in the browser, loaded on click.
- Record the module rule in AGENTS.md.
