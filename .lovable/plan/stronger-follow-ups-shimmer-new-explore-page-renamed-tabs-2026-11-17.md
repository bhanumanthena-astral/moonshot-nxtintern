# Stronger Follow ups shimmer, new Explore page, renamed tabs

## 1. Follow ups shimmer: easier to notice
- The ring of light gets thicker (about 2.5px instead of 1.5px), brighter teal, and a longer streak of light.
- A soft teal glow pulses around the card while it runs.
- It plays 3 slow rounds (about 2 seconds each), then fades out. It still runs once each time you open Home.
- People who turn off motion on their device still won't see it.

## 2. Explore page (was Search)
Laptop layout:
```text
+-----------------+------------------------------------------+
| FILTERS (fixed) |  Explore                                 |
| Type            |  [ Search roles, companies...      ]     |
|  o All     36   |  Active: [Year 2 x] [Remote x]  Clear all|
|  o Internship 12|  24 results  ·  Sort: Closing soon v     |
| Year  1 2 3 4   |  +--------+ +--------+ +--------+        |
| Branch (list)   |  | card   | | card   | | card   |        |
| Mode  chips     |  +--------+ +--------+ +--------+        |
| Where chips     |                                          |
| Closing  Today/ |                                          |
|  This week/Month|                                          |
| [Reset]         |                                          |
+-----------------+------------------------------------------+
```
- A fixed left sidebar (stays in place while the results scroll). Every tap filters right away; there's no "Show results" step.
- Each option shows how many results it gives, for example "Internship 12".
- A new "Closing" filter: Today, This week, This month.
- Above the results: the search box, removable chips for each active filter with "Clear all", the result count, and a sort choice (Closing soon / Newest / Highest pay).
- Phone: the sidebar becomes a "Filters" button that opens the same panel from the bottom with a "Show N results" button. Swipeable type chips stay under the search box.
- Empty state: "No matches", with a one-tap way to remove the last filter.

## 3. Tab names
- Search becomes **Explore** (compass icon). Applications becomes **My Applications**. Profile becomes **My Story**. Home stays Home.
- The page headings match: "Explore", "My applications", "My story".
- On the phone bottom bar, the selected tab may show a shorter label if the name doesn't fit.

## Technical details
- `src/styles.css`: update `shimmer-border`. The `::before` ring gets 2.5px padding, a wider and stronger conic arc, and 3 iterations of 2s, plus a `box-shadow` pulse keyframe on the element. Reduced motion stays respected.
- `src/components/StudentNav.tsx`: update STUDENT_TABS labels and icons. AppHeader uses the same list.
- `src/routes/explore.tsx`: rewrite the layout as a grid `lg:grid-cols-[260px_1fr]` with a `sticky top-20` aside. Add a FilterPanel component shared by the aside and the phone Sheet, with live counts computed by `matches` with one field swapped. Add `closing` to `Filters` and `matches` in `src/lib/data.ts`, add a sort helper, update tests, and update head().
- Update the headings and head() titles in `applications.tsx` and `profile.tsx`.
- Check Home, Explore and the tabs on laptop and phone.
