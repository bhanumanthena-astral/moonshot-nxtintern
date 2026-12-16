# Update landing page with the new files

## What changes
- Replace the current landing page with your new version (new copy, sections, design and the new voice-over clips).
- Keep every Sign up, Get started and Log in button opening the app's sign-up / log-in box, exactly as today.
- Keep the current "Your board is ready" section in place of the new one: Continue with Google, email sign-up, college-code sign-up, resume option, and the click fix on its animated border.

## Steps
1. Swap in the new page and the 13 new voice-over clips.
2. Move the current "Your board is ready" block (layout, styles, Google button) into the new page where its version sits.
3. Re-add the connection script that sends every Sign up / Get started / Log in / Google click to the app, and stops the old external nextintern.com/login links from leaving the site.
4. Check on laptop and phone: each button opens the sign-up box, Google works, and the walkthrough / voice-over still plays.

## Technical details
- Files: public/landing/index.html, public/landing/landing-vo/*.mp3.
- Port from current file: `.g-btn`/`.su-google` styles, `#join` section markup, `.panel::before{pointer-events:none}`, and the `ni-auth` postMessage handlers (signup submit, `send(mode,tab)`, `[data-google]`, `[data-portal]` interception).
