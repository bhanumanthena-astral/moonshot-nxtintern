# Notice carousel on Student Home

Replace the single urgent banner above the opportunity columns with a rolling notice carousel.

## What the student sees
- All notices for them (everyone + their college), urgent and pinned first, then newest.
- Each notice shows for 5 seconds, then slides to the next; after the last it loops back to the first.
- Pauses while hovered/touched or when the tab is hidden; no auto-roll with reduced motion.
- Visual cues: "2 of 5" counter, a row of dots (the current dot fills like a 5-second progress bar).
- Jump to any notice by tapping its dot; previous/next arrows; swipe on phone.
- Each slide keeps its kind chip (Urgent coral, Internship, Event, General), headline, short text and "View opportunity" link; seeing a slide marks it read.
- Minimise: collapses to a slim one-line bar ("5 notices · Latest: ...") with an expand button.
- Close: hides the section; a small "Show notices" link remains near "Your opportunities", and the bell in the top bar still has every notice. New notices bring the section back.
- Minimised/closed choice is remembered on this device.

## Technical
- New `NoticeCarousel` in src/components/NoticeBoard.tsx, reusing noticesStore filtering/sorting already used by NoticeBell; replaces `UrgentBanner` in src/routes/index.tsx (same build-step slot).
- View state (open/minimised/closed + last-seen newest notice id) in localStorage.
- Small test for the ordering and auto-advance wrap (index after last returns to 0).
