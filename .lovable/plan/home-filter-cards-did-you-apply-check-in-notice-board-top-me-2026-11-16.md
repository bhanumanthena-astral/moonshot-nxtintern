# Home: filter cards, "Did you apply?" check-in, notice board, top menu

Matches the uploaded reference image.

## 1. Top filter cards (Home)
- Under "Hi {name}" show "{year} year · {branch} · Updated 2 hours ago" and a teal "Focus: an internship · Change" pill on the right (opens the type chips).
- Five tappable count cards in a row: Open for you, Close by Sunday, Within 10 days, Beginner-friendly, New since your last visit.
- Tapping a card selects it (navy fill, like the image) and filters the sections below; tapping again clears it. Default: "Open for you" selected.
- Phone: cards scroll sideways in one row.

## 2. "Last week you picked ..." check-in
- Soft gold card listing items you saved or applied to in the last 7 days whose status isn't set yet.
- Buttons: "Applied to both / Applied" , "Just one" (then pick which), "Not yet".
- Choosing updates each item's status (Applied / Not yet); the strip hides once answered, with an Undo toast.
- Status also shows as a small chip on those opportunity cards and in Saved.

## 3. Notice board (right panel)
- Laptop: right-side panel, expanded by default (about 320 px) with a collapse button; collapsed it becomes a slim strip (about 56 px) with icons and an unread count badge for Urgent, Internships, Events, General. Clicking an icon opens the panel on that category.
- Each notice: category tag, title, short text, time ("2 hours ago"), optional link to an opportunity; pinned/urgent ones on top; unread dot, marked read on open.
- Phone/tablet: a bell button in the header opens the board as a bottom sheet.
- Seeded admin notices; Super Admin gets a simple "Notices" page to post/remove notices (stored in the browser, shared with the student board).
- Open/closed choice remembered.

## 4. Menu moves to the top
- Remove the left side rail on laptop; Home, Search, Saved, Profile become tabs in the top header, next to the logo.
- Phones keep the bottom tab bar (four tabs unchanged).

## Technical details
- data.ts: add `quickFilters` counts/predicates (closes by Sunday IST, within 10 days, beginner-friendly = 1st/2nd year or tag, new since lastVisit) with tests.
- store.ts: `applications: {id, status, at}` and `savedAt` timestamps, `lastVisit`, `noticeRead`, `noticePanelOpen`; actions `setStatus`.
- demo-stores.ts: notices store + seed; new `NoticeBoard.tsx`, `QuickFilterCards.tsx`, `ApplyCheckIn.tsx`; route `admin.notices.tsx`.
- StudentNav.tsx: drop side rail; tabs rendered in AppHeader for laptop.
