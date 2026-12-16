# Rename "SRM University AP" to "SRM University"

Use the name **SRM University** everywhere the college is shown: the Institution Admin portal (page titles, sidebar, students, opportunities, clicks, notices, setup), the Super Admin college list and accounts, the Student portal (Riya's college, profile and settings), and the demo notices and toasts. "SRM AP" in short labels becomes "SRM" too.

The landing page mention stays as it is, unless you want that changed as well.

## Technical notes
- Change the `INST_COLLEGE_NAME` constant and the seed strings in src/lib/seed.ts, src/lib/demo-seed.ts, src/lib/institution.ts and src/lib/institution-data.ts, plus the route copy under src/routes/institution.* and account.tsx.
- Students are tagged by college name, so browsers that already saved "SRM University AP" would drop out of the Institution list. Add a one-time migration in store load that renames it, and bump the colleges and accounts store keys so the stored copies reseed.
- The city stays "Amaravati, Andhra Pradesh" and email domain stays srmap.edu.in.
- Update tests that assert the old name.
