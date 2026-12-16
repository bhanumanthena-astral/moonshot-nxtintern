# Split Profile (settings) from My Story (resume and documents)

## 1. New Profile page (opened from your avatar, top right)
- In the avatar menu, "Profile" opens a new **Profile and settings** page.
- What moves there from today's My Story page: Alerts (the WhatsApp and Email switches and the WhatsApp preview).
- It also shows your account: sign-in email, and a shortcut to "Edit personal details in My Story".
- A "Log out" link sits at the bottom.

## 2. My Story becomes your career vault
Everything an application form usually asks for, kept in one place.

```text
+--------------------------------------------------------------+
| My Story                      Ready for auto-fill  [ 62% ]    |
| One place for your resume, documents and achievements.        |
+-------------------+------------------------------------------+
| Jump to           |  Personal       (name, mobile, college..) |
|  Personal         |  Summary        (short bio, 300 chars)   |
|  Interests        |  Interests      (chips, picks count)      |
|  Summary          |  Education      (degree, CGPA, 10th/12th) |
|  Education        |  Experience     (internships, roles)      |
|  Experience       |  Projects       (title, link, what I did) |
|  Projects         |  Skills         (tag chips)               |
|  Skills           |  Achievements   (awards, certificates)    |
|  Achievements     |  Links          (LinkedIn, GitHub, site)  |
|  Links            |  Documents      (upload tiles)            |
|  Documents        |                                          |
+-------------------+------------------------------------------+
```
- **Ready for auto-fill meter:** a percentage, plus a list of what's missing (for example "Add your CGPA", "Upload a transcript"). Each missing item jumps you to that section.
- **Sections:**
  - Personal details, which you can edit here: name, mobile, date of birth, gender, city, college, branch, year, semester, roll number.
  - Summary, plus Skills as tag chips.
  - Interests (moved from the old page): what appears in Picked for you, with the "N open opportunities match" line.
  - Education, Experience, Projects and Achievements, each as a list of entries you can add, edit and delete.
  - Links to your LinkedIn, GitHub and personal site.
- **Documents:** tiles for Resume, Cover letter, Transcript or marksheet, College ID, Certificates, Bonafide or NOC letter, and Other.
  - Each tile shows the file name, when you uploaded it, and Replace or Remove buttons.
  - Certificates and Other can hold several files.
- Your Resume moves here from the old page.
- **Seed data:** the sample student gets sample entries, so the page doesn't look empty.
- A small note at the bottom: "Your future NextIntern assistant will use these details to fill applications for you, only when you ask."
- **Phone:** designed for phone first.
  - One column, and the jump list becomes swipeable chips that stay at the top while you scroll.
  - Each section folds closed and shows a short summary line when folded, for example "2 projects".
  - Add and edit open from the bottom of the screen, with large fields and a fixed Save button.
  - Document tiles sit two per row, and nothing is hidden behind the bottom tab bar.
- **Demo limit:** only the file names and dates are kept, not the files themselves.

## Technical details
- New `src/routes/account.tsx` (Profile and settings) takes the Alerts block; About you moves to My Story as Personal details from `profile.tsx`. The AppHeader avatar menu item points to `/account`.
- `src/routes/profile.tsx` is rewritten as My Story (the `/profile` URL stays, so the tab is unchanged).
- New `src/lib/story.ts` holds:
  - A typed `StudentStory` schema: summary, interests (kept on student), education[], experience[], projects[], skills[], achievements[], links, personal extras (dob, gender, city, rollNo), documents[] where each document has {kind, name, uploadedAt}.
  - `storyCompleteness(story, student)` and `missingItems()`.
  - `agentProfile(student, story)`, which returns one flat, form-ready object (name, email, phone, college, CGPA, links, document list). The future agent reads only this.
- A `story` field is added to the store with add, update, remove and setDocument actions, seeded for the demo student.
- Tests for completeness, missing items and agentProfile.
- A new AGENTS.md rule: a student's form-fill data comes only from `agentProfile` in `src/lib/story.ts`.
- Check both pages on laptop and phone.
