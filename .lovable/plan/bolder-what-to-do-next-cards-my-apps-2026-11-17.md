# Bolder "What to do next" cards (My Apps)

## What changes
Right now each card's top band is a very pale wash (pale pink, pale mint, pale grey), so the cards look faded. The new look uses the same strong colour bands as the Home columns:

- **Top band:** a full-colour gradient with white text, matching Home:
  - Urgent deadline: coral to orange (only for real urgency, as the design book says)
  - Interview and progress steps: deep teal
  - Planning and general nudges: navy to blue
  - Offer: gold (with dark text so it stays readable)
- **Icon:** sits in a frosted white circle on the band and is drawn in the band's colour, so it stands out instead of looking grey.
- **"Step 1 of 2":** becomes a small white pill on the band, slightly bigger than now so it's easier to read.
- **Card body:** stays white, with a thin border and soft glow in the card's colour so each card reads as one piece.
- **Buttons:** stay as they are (coral for Apply-type actions, solid teal or navy for the main action, outline for the second action), with a little more weight on the outline button.
- Cards keep the same size, layout, wording and order, on laptop and phone.

## Check
- Laptop and phone: open My Apps with sample data that shows each card type (urgent deadline, interview prep, plan this week, offer). Confirm text is readable on every band, and that there's no overflow on phone.

## Technical details
- `src/routes/applications.tsx` `NudgeCard`: swap the `HEAD` map from tinted washes to the existing gradient utilities (`bg-col-today`, `bg-col-picks`, `bg-col-week`, `bg-col-offer`) with `text-primary-foreground` (gold uses `text-gold-foreground`). Add a per-tone border/shadow class and an icon colour class. Make the step label a pill at 13px.
- No new colours: reuse the tokens and gradient utilities already in `src/styles.css`.

---

# Better "Quick check" status box (after sign-in)

## What changes
Right now the box is plain white with small grey pill buttons that all look the same, and nothing stands out.

- **Header band:** the navy-to-teal gradient used on the My Story card, with the title "Quick check: where are these?" in white and a small line icon. Below it, the "most important step" line, with "personalise every card" picked out in teal.
- **Progress:** a thin progress bar under the header that fills as each card gets answered ("1 of 2 updated").
- **Each opportunity:** shows the logo initials, title, company, and its deadline in words (e.g. "2 days left · Thu 19 Nov", coral only when urgent).
- **Status buttons:** an even 3 x 2 grid of equal-size buttons at 14px, each with a small dot in its status colour (Applied teal, Shortlisted and Interview navy, Offer gold, Not selected grey, Not yet plain). The picked one fills with its colour.
- **After answering:** the card shrinks to a single row with a tick, the chosen status, and a "Change" link, so the next card moves up.
- **Footer:** the 5-second countdown ring stays, now beside a clear "Go to Home" button that appears in the same spot. The rules stay the same: it can't be closed for 5 seconds, and it closes on its own once every card is answered.
- Works the same on phone, where the box fills most of the screen and the buttons stay big enough to tap.

## Check
- Laptop and phone: sign in, watch the box open, answer one card (it shrinks), tap Change (it opens again), answer all (the box closes), and check the countdown and Go to Home.

## Technical details
- `src/components/StatusCheckDialog.tsx`: restyle only, with no logic change. Header uses `bg-hero` with `text-primary-foreground`, hiding the default close X during the lock as today. Each row reads `deadlineLabel(o)` from `src/lib/data.ts` and the status tone from `src/lib/status.ts`. Answered rows show a compact view with local "editing" state. Status grid is `grid-cols-3`, `h-10`, `text-sm`.
