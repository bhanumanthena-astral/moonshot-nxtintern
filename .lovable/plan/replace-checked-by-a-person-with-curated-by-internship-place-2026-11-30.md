# Replace "checked by a person" with "Curated by internship placement experts"

## What changes
Every place that says a person checks each listing will instead say the listings are curated by internship placement experts.

Landing page:
- Page description (search/share text): "Checked by a person and sorted by when it closes" becomes "Curated by internship placement experts and sorted by when it closes."
- The "Checked by a person" chip near the top becomes "Curated by placement experts".
- Story step 2 heading "Checked by a person" becomes "Curated by internship placement experts". Its text ("A validator opens the link…") is reworded to "Our internship placement experts confirm the link, the deadline and the eligibility before anything goes live. Broken and expired links never reach your board."
- The sample card strip "Checked by a person" becomes "Curated by placement experts".

Story mode (narrated walkthrough):
- Scene 4 subtitle "Before it reaches you, a real person checks it…" becomes "Before it reaches you, it's curated by internship placement experts. The link works, the deadline is confirmed, and the eligibility is written in plain words."
- The recorded voice for that scene still says "a real person checks it". It needs a new recording to match; I'll keep the old clip unless you send a new one or want me to try generating a matching voice clip (it may sound different from the other scenes).

Student portal:
- Opportunity page line "Checked by the NextIntern team before posting." becomes "Curated by internship placement experts."

Left alone: the word "verified" in general descriptions (e.g. "Verified internships, hackathons and contests"), since it doesn't mention a person. The Validator portal keeps its internal name.

## Technical details
- Edit strings in public/landing/index.html (meta description line 7, chip line 798, step lines 856–857, sample card line 1211, VO array entry 4 `t`) and src/routes/opportunities.$id.tsx line 146.
- Audio public/landing/landing-vo/03.mp3 unchanged unless a replacement is provided.
- Check: open landing page, confirm new wording and no "Checked by a person" / "real person" text remains.
