# Show and change the real status on each opportunity page

## What is wrong
- The opportunity page only knows "Applied" or "Not applied". If you move an item to Shortlisted, Interview, Offer or Not selected (on My Apps), this page still says "Applied" in both the top tag and the status line.
- You can't change the status from this page at all. The only button is "I applied".
- On phone the status line doesn't show, because it sits only in the laptop Apply card.

## Fix
1. **Correct tag at the top:** It shows the real stage, for example "Shortlisted" or "Interview", using the same colours as the My Apps cards. Offer shows gold and Not selected shows grey.
2. **Status picker under Apply (laptop card and phone bar):** "Your status:" followed by a small dropdown with Not applied, Applied, Shortlisted, Interview, Offer and Not selected. A change saves right away, shows a short confirmation, and appears straight away on My Apps, the Home follow-ups and the top tag.
3. **4-dot progress line:** A small Applied → Shortlist → Interview → Offer line under the picker, the same as on My Apps, so the stage is clear at a glance.
4. **Fewer Apply buttons:** Once the status is Shortlisted or later, the phone bar shows the status picker instead of the big Apply button, since you've already applied.

## Technical details
- `src/routes/opportunities.$id.tsx`: replace `StatusLine` with a shared `StatusPicker` that uses `actions.setStatus` and reads `appStatus` from `useStore`, and render it in both the aside card and the phone bar.
- Reuse the stage labels and colours from `src/routes/applications.tsx`, moved into a small shared module so both pages match.
- Add a test that setting each status through the store reads back on the detail tag.
