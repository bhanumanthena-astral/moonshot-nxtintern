# One sign-up, right on the landing page

## What students will experience
1. **Sign up happens on the landing page.** The "Your board is ready" box and the "Get started" pop-up become the real sign-up. Nothing jumps to another page, so buttons no longer seem stuck.
2. **The box offers:**
   - "Continue with Google" (pretend for now: signs in a sample student using the Google account name and email).
   - Email + password, with an optional college code (shows "You'll be tagged to SRM University AP" as they type).
   - A "Log in" switch inside the same box for returning students. The header "Log in" link opens this box too.
3. **Resume step, inside the same box:** "Add your resume" drop area plus "Skip for now". After upload, a short "Reading your resume..." moment, then a result card: a ring showing how much of My Story is filled (for example 62%), a short list of what's still missing, and two buttons: **Continue filling** (opens My Story) and **Go to Home**.
4. **Home builds itself on every sign-in.** About 4-5 seconds: greeting appears, then the My Story card, Follow ups, the filter chips, and finally the deadline columns slide in one after another with a soft progress line ("Building your board..."). It plays every time someone signs in, not on normal page visits. People who prefer less motion get a quick fade instead.
5. **The separate sign-in page goes away.** Any old link to it opens the landing page with the sign-up box open. Signing out returns to the landing page.

## Technical details
- Root cause today: the landing page runs inside a frame and tries to move the whole browser window (`window.top`), which the Lovable preview blocks.
- Fix: the landing page sends a message to the app (`postMessage` to its parent) when any sign-up / log-in button is pressed; the app shows a React `AuthSheet` dialog layered over the landing frame. The landing page's built-in email/code forms are replaced by buttons that open this dialog, keeping the design copy.
- New `src/components/auth/AuthSheet.tsx` (steps: account -> resume -> result), reusing `joinCollege`, `previewCode`, `fillFromResume`, `storyCompleteness`, `missingItems`. Google button follows Google's button styling rules.
- `/login` route becomes a redirect to `/?auth=signup` (or `login`), which opens the dialog.
- Sign-in sets a one-time `justSignedIn` flag; Home reads and clears it to play a staged entrance (`HomeBuild` wrapper with stagger delays, ~4.5s total, `prefers-reduced-motion` respected).
- Tests: sign-in flag plays once then clears; result % equals My Story %.
