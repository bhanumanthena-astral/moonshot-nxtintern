# Simplify the interview prep card

## What the card will show
- Heading: "Prep for interview", the internship title and company (still clickable), and one line: "Read the role again before your interview."
- Two buttons:
  - **Open role** (main button): opens that internship's page at the About part.
  - **Practice interview** (small button with a mic icon): opens a new Interview practice page for that internship.
- I'll remove the three tick boxes, the Your profile and Ideas buttons, and "Mark interview done".

## New Interview practice page
- Shows the internship title and company, a short line saying the practice agent is coming soon, and a "Back to applications" link.
- It's a placeholder for now, so the interview agent can be plugged in here later.

## Technical details
- `src/routes/applications.tsx`: the interview case renders the reason line, then a `Link` to `/opportunities/$id` with `hash: "about"` and a `Link` to `/interview-prep/$id`. Remove the QUESTIONS and PREP constants, the Popover import and the prep-checklist code. The `prepDone` store field and the `togglePrep` action stay in the store but are unused.
- New `src/routes/interview-prep.$id.tsx`, wrapped in RequireStudent, with its own head() and a not-found state for unknown ids.
- Check on laptop and phone.
