# Custom illustrated icons for Applications

## What changes
Replace the stock line icons with a small set of **custom-made illustrated icons** in one consistent style, generated for this page. They are soft, flat, two-tone illustrations in the app's colours (navy, teal, gold, with coral only for urgent ones), and each sits on a gently rounded tile.

## Where they appear
**"What to do next" cards (top-left corner).** The small round icon becomes a larger 48px illustrated badge, and the heading sits beside it in two lines (kicker, then the date or detail). This gives the corner more presence and a less templated look.
- Closing soon: hourglass with a small coral flame
- Prep for interview: two chairs facing each other with a speech bubble
- Any news?: envelope with a small question mark
- Interview scheduled?: calendar page with a tick
- Plan it this week: weekly planner with a pencil
- Offer received: gold ribbon medal
- Not this time: compass pointing to a new path
- A small push / Get started: paper plane taking off

**Stage tiles at the top**
- Saved: bookmark ribbon
- Applied: envelope going into a mail slot
- Shortlist: clipboard with your name ticked on a short list (replaces the sparkle stars)
- Interview: two people across a table (replaces the target)
- Offer: gold medal (same as the offer card)

**Board column headers**
- Moving forward: a stepping-stones path going up (replaces the sparkle stars). The other columns use the matching stage icons.

## How it looks
- One style across all icons: same line weight, same 2-tone fill and the same rounded tile, so they read as one family.
- Icons are generated once and saved with the app, with no live generation.
- I'll show you the full set first. If any don't look right, I'll redo them before going further.

## Technical details
- Generate ~14 transparent PNGs (premium quality, 512px) into `src/assets/icons/`, with a shared style prompt.
- Add an `AppIcon` component (`src/components/AppIcon.tsx`) that maps a name to the imported image and sets its size.
- `src/routes/applications.tsx`: replace the lucide icons in `STAGE_UI`, `COLS` and `NudgeCard`. Restyle the NudgeCard header so the 48px badge sits beside a two-line kicker.
- Keep the small lucide UI glyphs (chevrons, external link, checkmarks), because they are controls, not illustrations.
