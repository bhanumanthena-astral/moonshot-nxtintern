## Technical details
- Rewrite `MiniCard` in `TimeframeBoard.tsx` only; the Search and Saved cards are unchanged unless you want them to match later.
- Use `deadlineLabel(o)` to split the relative text ("8 days left" / "Closes today") from the date, instead of `DeadlineText`'s single string; dot colour follows urgency (coral only for today or tomorrow, per the design book).
- Title uses `line-clamp-2 min-h-[2lh]`; chips use `max-w-full truncate`; `OrgAvatar` sized to `h-9 w-9 rounded-lg`.
- Use the existing tokens only (card, muted, gold prize chip, coral Apply, teal reason). Check the board and the full-screen view in the browser.
