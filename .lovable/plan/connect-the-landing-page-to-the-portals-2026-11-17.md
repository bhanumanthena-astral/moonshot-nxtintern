# Connect the landing page to the portals

## What students will experience
1. **Landing page first.** Signed-out visitors opening the main address see the uploaded NextIntern landing page (all sections, story mode and voice-over kept). Signed-in students go straight to their Home.
2. **Every landing button leads into the app.** "Get started", "Start your board", "Sign up" go to sign-up with email; "I have a college code" / "Join with a college code" go to sign-up with the code box open; "Log in" goes to log-in. The landing page's own email/code dialog passes what was typed into sign-up, so nothing is typed twice.
3. **Short sign-up.** Email plus college code, or just email. Tagging stays the same (roster email, then code, then email domain, otherwise NextIntern University).
4. **Resume step (optional).** Next screen: "Upload your resume" with a big drop area and a clear "Skip for now". On upload, a short "Reading your resume..." moment, then My Story is filled with sample details (name, education, skills, projects, links) - simulated for now, real reading comes with the backend. Either way the student lands on Home.
5. **Home shows what is left.** The existing My Story card shows the % and the pending items with Continue.
6. **Apply gate.** If basic details or interests are missing, tapping Apply anywhere (cards, opportunity page, check-ins) opens a dialog: "Finish your basics to apply" listing the missing items, with "Update My Story" (jumps to the right section) and "Not now". Once basics and interests are complete, Apply works as today.
7. Portal switcher and the other three portals are unchanged.

## Technical details
- Landing HTML/CSS/JS copied into `public/landing/` (voice-over mp3s uploaded as assets); `src/routes/index.tsx` renders it full-screen for signed-out users and the student Home when signed in. Landing links (`nextintern.com/login`, `data-open`, `data-go`) rewritten to `/login?mode=signup&email=..&code=..`.
- `/login` gets validated search (`mode`, `email`, `code`) and a new step 3 "resume" screen; the old multi-field profile step is trimmed to keep sign-up to email/code.
- `src/lib/story.ts`: add `basicsReady(story)` (name, mobile, stage, branch, at least one interest) and `fillFromResume()` (simulated parse into StudentStory).
- New `ApplyGate` hook/dialog used by every Apply button (OpportunityCard, TimeframeBoard, opportunity page, ApplyCheckIn, InfoSpace).
- Tests: basicsReady false when interests empty, true when complete; Apply blocked until ready.
