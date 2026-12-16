# Put the My Story card above Follow ups on Home

## Change
- On Home, the "Hi Riya" My Story card moves to the top of the left column, with the Follow ups card below it.
- This applies on both laptop and phone (the phone shows the shorter version of each card).
- During the sign-in build-up animation, the My Story card appears first and Follow ups next, so the order stays the same as it builds.

## Check
- Laptop and phone: open Home after signing in and confirm My Story is on top and Follow ups is right below it.

## Technical details
- `src/routes/index.tsx`: swap the two build-step blocks in the left column so ProfileCard/ProfileStrip come before FollowUps, and swap their build delays (profile 0.7s, follow ups 1.4s).
- Update the Student Home rule in `AGENTS.md` that lists the left column order.
