# Make the interview prep card clickable

Right now the prep card only has three tick boxes. Nothing on it takes you anywhere.

## Changes
- The opportunity title and company on every "What to do next" card become a link to its details page.
- Each prep item keeps its tick box and gets a small link on the right:
  - "Re-read the role": an "Open role" link to the details page, which jumps to the About and Eligibility part.
  - "Two project stories ready": a "Your profile" link to the Profile page, where the projects and resume live.
  - "One question to ask them": an "Ideas" button that opens 3 sample questions to ask the interviewer. The student can copy one with a single tap.
- Opening the role ticks "Re-read the role" for you, and you can still untick it.
- Once all three are ticked, the card says "You are ready" and shows a "Mark interview done" button.

## Technical details
- `src/routes/applications.tsx`: give NudgeCard a link on the title (`/opportunities/$id`). Inside PREP, each item gets a link, either a `Link` to `/opportunities/$id` with `hash: "about"`, a `Link` to `/profile`, or a popover with 3 static questions and a copy button. When all items are done, the footer shows the done state.
- Check on laptop and phone with the sample student.
