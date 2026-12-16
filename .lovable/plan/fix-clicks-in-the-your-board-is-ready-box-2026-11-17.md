# Fix clicks in the "Your board is ready" box

## What is wrong
The colourful animated ring around the "Your board is ready" box is drawn as an invisible layer on top of the whole box. Clicks hit this layer, never the Google button, the email and code fields, or the Sign up buttons. I confirmed this by checking what sits under the Google button: the ring layer, not the button.

## Fix
- Let clicks pass through the ring so it stays a decoration only. The ring looks the same.
- Check that nothing else on the landing page has the same problem, such as other glowing borders or badges.

## Check after the fix
- On laptop and phone: click Continue with Google, type an email, enter a college code, and press each Sign up button. Each one should open the next step (the sign-up or resume step).

## Technical details
- `public/landing/index.html`: add `pointer-events:none` to `.panel::before`, which is an absolutely positioned `inset:-2px` gradient ring sitting above the static form content.
- Search the same file for other absolutely positioned decorative `::before`/`::after` layers over interactive content and apply the same rule.
