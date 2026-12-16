# Add "Continue with Google" to the "Your board is ready" box

## What students will see
- A white "Continue with Google" button (official Google look) at the top of the "Your board is ready" section on the landing page, above the email and college-code forms, with a thin "or" line under it.
- The same button in the landing page's "Get started" pop-up, since both use the same sign-up block.
- Tapping it skips the email step and goes straight to "Add your resume" (Google is still pretend: it signs in a sample student). If a college code is typed in that box, it is kept, so the student is still tagged to their college.
- Works the same on phone and laptop; the button spans the full width of the box.

## Technical details
- `public/landing/index.html`: add a Google button to the `tpl-su` template plus small CSS matching Google's light button rules; on click it posts `{ type: "ni-auth", mode: "signup", google: true, code }` to the app.
- `src/routes/index.tsx`: pass `google` through to the sign-up box's request.
- `src/components/auth/AuthSheet.tsx`: when a request has `google: true`, run the existing Google step immediately and open on the resume step.
