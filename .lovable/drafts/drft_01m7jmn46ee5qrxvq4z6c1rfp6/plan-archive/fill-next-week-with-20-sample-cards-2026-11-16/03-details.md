## Technical details
- Add a `NEXT_WEEK_DEMO` list (20 items) to the seed data, with deadlines computed relative to now (+8 to +14 days, IST), status "Open now", `postedAt` older than the "new" window, and no interest overlap so they don't move into Recommended.
- Append them to `OPPORTUNITIES`; eligibility left open to all years and branches so they show even with "Show all" off.
- Confirm the existing Show more / Show less step in `TimeframeBoard` (6 at a time) and tweak the button label to show how many remain.
- Run the tests and check the column on laptop and phone.
