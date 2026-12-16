# Replace the NextIntern logo

The logo sits in one shared top bar used by all four portals (Student, Validator, Institution Admin, Super Admin), so one change updates every portal.

## Changes
- **Top-left logo (all portals):** Replace the white "N" in the navy box with your uploaded ribbon "N", shown on its own with no box or background. It sits next to the "NextIntern." wordmark at roughly 32px, and only the logo shows on phones.
- **Favicon:** Make a small, square browser-tab icon from the same logo and remove the old default icon.

## Technical details
- The uploaded SVG is a 1024px image wrapped in an SVG (about 460 KB). For the header, upload it once as a CDN asset and use a plain `<img>` with alt "NextIntern" in `src/components/AppHeader.tsx`.
- For the favicon, render 64x64 and 32x32 PNGs into `public/`. Point `__root.tsx` head links to `/favicon.png` and delete `public/favicon.ico`.
