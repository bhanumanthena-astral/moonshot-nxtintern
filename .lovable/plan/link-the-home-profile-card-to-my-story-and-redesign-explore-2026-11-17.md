# Link the Home profile card to My Story, and redesign Explore filters

## 1. Are they linked today?
No. They use two different scorecards:
- **Home card** counts 4 steps (basic details, interests, resume, WhatsApp alerts). Each is worth 25%.
- **My Story** counts 13 checks (mobile, date of birth and city, roll number, interests, summary, degree CGPA, Class 12 marks, project, 3 skills, LinkedIn or GitHub, resume, transcript, college ID).

So a student can see, for example, 75% on Home and 46% in My Story at the same time.

## 2. Make them one number
- The Home card (laptop) and the phone strip show the **same %** as My Story's "Ready for auto-fill" meter, using the same 13 checks.
- In place of "Step 1 of 4", the card shows the **next missing item** from My Story, such as "Next: Add Class 12 marks". The Continue button opens My Story at that section.
- The small dots become a section progress row: Personal, Interests, Education, Projects and skills, Links, Documents. Each one fills in when its items are done.
- WhatsApp alerts leave the % because they are a setting, not story data. If alerts are off, a small "Turn on WhatsApp alerts" link stays on the card and opens Profile and settings.
- At 100%, the card keeps today's Saved and Applied counts.
- Any change in My Story shows on Home right away, because both read the same saved data.

## 3. Explore: better left-side filters (laptop)
- **Header:** "Filters", a count of active filters, and Reset all. A live line underneath shows the result, such as "18 opportunities match".
- **Search inside the panel:** a small search box to find a branch quickly.
- **Collapsible groups** (Type, Closing, Year, Mode, Where, Branch) with clear titles, an open/closed arrow, and the chosen value shown when a group is closed (for example "Branch · CSE").
- **Type** becomes a list with a small line icon per type and its count. The chosen row is a soft teal pill, with no heavy fill.
- **Closing, Year, Mode, Where** become even, tidy chip rows. Options with no matches stay visible but faded, with a "0" count.
- **"For me" quick toggle** at the top. It fills Year and Branch from the student's own profile in one tap.
- **Branch:** shows the top 6 with "Show all N". Your own branch is pinned first.
- The whole panel scrolls inside itself, with a soft fade at the bottom, and follows the student-portal styling: teal for selected, no coral.
- The phone filter sheet uses the same panel, so both match.

## Technical details
- Replace `profileSteps`/`completion` usage in `ProfileCard`/`ProfileStrip` with `storyChecks`/`storyCompleteness` from `src/lib/story.ts`, and add a `storySections()` helper there grouping checks by section. Keep `profileSteps` only if other callers need it; update the `src/test/profile.test.ts` / `story.test.ts` tests to assert Home % equals My Story % for the same data.
- Deep-link: My Story sections get anchors (`#education` etc.); the card links with `hash`.
- Explore: refactor `FilterPanel` in `src/routes/explore.tsx` into collapsible groups (existing filter logic, counts and `matches` unchanged); add the "For me" preset using `student.year`/`student.branch`.
- Update the AGENTS.md rule for profile completion so it names `src/lib/story.ts` as the single source.
