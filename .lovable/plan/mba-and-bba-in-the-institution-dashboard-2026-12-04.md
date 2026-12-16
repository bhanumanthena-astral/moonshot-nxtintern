# MBA and BBA in the Institution Dashboard

## Changes
- Replace **Business** with **MBA** and add a separate **BBA** row in the department breakdown.
- Populate both programmes with realistic demo students and activity, splitting the existing business share rather than increasing SRM’s overall student total.
- Restrict MBA demo students to **Years 1–2** and BBA demo students to **Years 1–3**; engineering programmes retain Years 1–4.
- Keep department filters, student details, Apply-click records and Excel exports consistent with these programme names. When a programme is selected, offer only its valid years and clear any incompatible year selection.
- Give the department chart enough room for seven readable rows without changing the dashboard’s overall style.

## Technical details
- Update the institution department seed definitions and deterministic student generator, including programme codes, department weights and programme-specific year selection.
- Keep programme-duration rules in the shared Institution logic so dashboard, Students and Apply-click filters use the same rules.
- Leave unrelated Business interests and opportunity categories unchanged.

## Validation
- Add tests asserting MBA students are only in Years 1–2, BBA students are only in Years 1–3, and both programmes have populated demo records.
- Confirm the seeded student count remains 6,146, plus Riya in the presentation account.
- Run the relevant existing tests and verify department rows and programme/year filtering on desktop and phone.