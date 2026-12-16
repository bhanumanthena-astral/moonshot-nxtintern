# Riya’s demo as the default student portal

## Result
Opening the app will show Riya Sharma’s populated Student Home automatically, without clicking **Reset demo data** or signing in first.

## Changes
1. Make the main student store start with Riya at **SRM University**, her existing 85%-complete My Story, followed companies, and all 14 tracked opportunities across Saved, Applied, Shortlisted, Interview, Offer and Not selected.
2. Apply this starting state once to browsers already using the older demo, including the current presentation browser, so an empty or partially filled profile no longer requires a manual reset.
3. Save subsequent changes normally. Reloading or moving between portals must not overwrite edited details, saved roles or application statuses.
4. Keep **Reset demo data** as an optional way to restart the presentation. Explicit logout will still show the landing page, with its existing sign-up and login buttons intact.
5. Keep the current opportunities, notices and SRM Institution Admin analytics unchanged; Riya’s student data will continue feeding the institution views.

## Technical details
- The current store starts with `student: null` and empty tracking. Home calls `seedDemo()` only after entering the dashboard; that action does not create Riya and preserves any existing story. Only `resetDemo()` currently installs Riya’s complete starting state.
- Move automatic initialization into `src/lib/store.ts`, using the existing shared data in `src/lib/demo-seed.ts` rather than duplicating it across screens. Remove reliance on the Home-only seeding effect.
- Use a versioned, one-time browser migration for the new default. Keep browser storage loading hydration-safe and preserve an explicit logout after migration.
- Update the architectural rule in `AGENTS.md` to describe store-level demo initialization.

## Verification
- Test a fresh browser: Riya, SRM University, 14 tracked roles and 85% My Story appear without Reset.
- Test an older saved demo: the first load installs the complete presentation state.
- Test that edits and status changes survive refresh, and that logout survives refresh without silently signing back in.
- Open Home, My Apps, My Story and Institution Admin in the browser; confirm the populated data is visible and connected. Run relevant existing tests plus initialization and persistence tests.