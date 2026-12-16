## 4. Bottom menu bar
- A floating rounded bar sitting a little above the screen edge, in frosted glass with a soft shadow.
- The active tab becomes a **teal pill holding both the icon and its label**, for example "Home", which slides smoothly between tabs. Inactive tabs show only their icons in grey, so the active one stands out clearly.
- Saved shows a small count badge when you have saved items.

## Technical details
- `FollowUps.tsx`: drop left bar; status badge as DropdownMenuTrigger; 4-dot progress line; Rejected/Clear in menu.
- `index.tsx`: on `sm:hidden`, replace TypeChips/Show-all row with a Filters button opening a shadcn Sheet (side bottom) containing both; keep desktop row.
- `TimeframeBoard.tsx` phone: gradient segmented tabs (`c.cls` active, `opacity-60` others), remove duplicate in-column Head, columns `w-[calc(100%-24px)]` for peek, one-time hint stored in the store (`swipeHintSeen`).
- `StudentNav.tsx`: floating `inset-x-3 bottom-3 rounded-2xl` bar; active item `bg-teal-deep text-primary-foreground` pill with label, animated layout via CSS transition; adjust page bottom padding.
