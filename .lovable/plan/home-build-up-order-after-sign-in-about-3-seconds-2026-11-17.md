# Home build-up order after sign-in (about 3 seconds)

## What changes
Right now the "Your opportunities" title appears first, and all the columns show up together. The new order:

1. My Story card ("Hi …"), top left
2. Follow ups card, right after it
3. "Your opportunities" title and "N close this week"
4. Quick filter row
5. The urgent banner (e.g. "Google STEP closes tonight"), if there is one
6. The opportunity columns one after another from left to right (Closing today, This week, and so on). Each column slides in with its header, then its cards drop in one by one before the next column starts.

The whole build-up takes about 3 seconds instead of about 4.5. The progress bar at the top runs for the same 3 seconds, and the "Quick check" status box opens just after it finishes.

On phone the order is the same: My Story, Follow ups, title, banner, then the column tabs one by one, then the cards of the visible column one by one.

## Check
- Laptop and phone: sign in and take screenshots during the build-up at short intervals to confirm the order above and that it finishes by about 3 seconds.
- Confirm the status check box still opens after the build-up.

## Technical details
- `src/routes/index.tsx`: build-step `--d` delays: profile 0s, follow ups 0.25s, title 0.5s, filter row 0.7s, banner 0.9s; the columns wrapper itself has no delay. Change the `StatusCheckDialog` delay from 4600 to about 3100.
- `src/components/TimeframeBoard.tsx`: set inline CSS vars per column (`--c` = column index) on each laptop section and phone tab, and per card (`--i` = card index) on MiniCard wrappers and See all, so the stagger is computed rather than hardcoded.
- `src/styles.css`: replace the nth-child card delays with `animation-delay: calc(1.1s + var(--c) * 0.35s + var(--i) * 0.07s)` (capped so the last cards land by about 2.6s), using a shorter 0.4s build-in animation for columns and cards. Set the build bar and fill to about 3s. Reduced-motion behaviour stays as a quick fade.
- Update the build-up wording in `AGENTS.md`/the CSS comment from about 4.5s to about 3s.
