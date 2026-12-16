# Student Portal redesign from the UX Design Book

Restyle and restructure the Student Portal to match the design book. Validator, Institution and Super Admin portals keep working but pick up the new colours automatically.

## Visual language
- Colours: Midnight Navy text, Electric Coral only for Apply and real urgency (one coral button per screen), Emerald Teal for selected chips and positive states, Champagne Gold chips for prizes, white background, light theme only.
- Working shades: Coral Deep for small urgent text, secondary text grey, divider, Teal Deep for links, input border.
- Type: Bricolage Grotesque for headings, Inter with tabular figures for everything else; nothing essential under 14 px.
- Three surface levels: flat (lists), raised (cards), overlay (sheets, toasts, Apply bar).

## Navigation
- Four tabs: Home, Search, Saved, Profile. Fixed bottom bar on phone and tablet; side rail on laptop.
- Alerts (digest settings) move inside Profile.
- Portal switcher stays top right.

## Onboarding (STU-01, STU-02)
- Two short screens: email and name, then mostly taps (college prefilled, branch, year chips, interests chips).
- Live counter "X opportunities match you" updates with each tap.
- Interest list from the book (Software development, AI and ML, Data science, Cybersecurity, ...).

## Home dashboard (STU-03 to STU-05)
- Greeting "Hi Priya", one line "5 close this week · Updated 2 hours ago".
- Type chips: All, Internships, Hackathons, Coding contests, Competitions, Events.
- Eligibility pill "Showing what you can apply for" with a Show all toggle.
- Sections in order: Closing today (always shown, with a helpful empty line linking to this week), Picked for you (rule-based, with a "Matches: ..." reason line), Closing this week, New this week, Closing next week, Opening soon, Always open. Four cards each, then "See all".
- Each item appears once, in its most urgent section, with a "New" tag when new.

## Opportunity card (six rows)
1. Type chip, New tag, Save button
2. Organisation logo or initials on a tint
3. Title, two lines max
4. Stipend or prize (gold chip for prizes) and mode
5. Short eligibility ("2nd and 3rd year · CSE, ECE")
6. Deadline written in words ("Closes today, 11:59 PM", "4 days left · Fri 20 Nov", "Opens Tue 1 Dec") plus Apply; Opening soon shows Save instead.
- Expired items never shown, except greyed out in Saved.

## Details and Apply (STU-06, STU-07)
- Key facts block, About, Eligibility, How to apply.
- Sticky bottom Apply bar naming the real destination ("Apply on kestrellabs.in · opens in a new tab"); click logged once per student; Save beside it.

## Search, filters, Saved (STU-10, STU-11)
- Search box plus filter sheet (type, year, branch, mode, location, stipend), sorted by closing date.
- Saved: sorted by closing date, closed items greyed, unsave with an Undo toast; Following list with a dot when a company posts.

## Profile and alerts (STU-08, STU-09)
- Profile details, interest chips, progress shown as unlocks ("Add skills: 23 more matches"), not percentages.
- Alerts: email and WhatsApp toggles, at most one WhatsApp a day, Sunday email summary preview.

## States
- Empty, loading skeletons, and friendly "busy" message designs for the main screens.

## Technical details
- Update tokens in src/styles.css (oklch versions of the palette, new shadow/surface tokens) and load Bricolage Grotesque + Inter in __root head.
- New components: BottomTabs / side rail, OrgAvatar, PrizeChip, DeadlineLabel, EligibilityPill; rewrite OpportunityCard, dashboard, explore (as Search), saved, profile, login.
- Extend seed data with interests, logo initials, "new" flag and destination domain; add a rule-based picks helper and section grouping in src/lib/data.ts, with tests for grouping (one-section rule) and deadline wording.
- "Today" for seed data stays relative to the real date.
