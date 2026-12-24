# T-275: Bento tiles look, step 1 (colours, fonts, Today)

Status: built
Task: [T-275](../tasks/TASKS.md)

## Problem
DK found the app unattractive and picked the "Bento tiles" look in Ocean blue, day and night,
from ten mock-ups (artifact "Ten looks for Track Me Fit"). DK wants the app to match the
template: its sizes, fonts and layout. DK also asked to stop tracking water and to cut text.
Page designs: artifact "Track Me Fit pages in Bento tiles". Design rules:
/mnt/project-files/trackmefit-notes/ui-principles-dec-2026.md.

## Acceptance criteria
1. Day and night colours follow the phone, with tinted tiles, a dark main button by day
   (light by night) and a floating dark tab bar.
2. Headings and big numbers use Sora; text uses Inter.
3. The day ring shows calories left (or over) in the middle and "eaten of target" under it;
   each part shows "eaten of target g", and "N g over" only when over.
4. Today shows two small tiles: "This week" (or "Today, N of M done" before any day counts)
   and "Weight", which opens Progress. The checklist items stay for screen readers.
5. Water is no longer tracked: no water card, no water app shortcut.
6. The journey bar shows on Progress, not on Today.

## Rules and reasons
No decisions change. Next up still gives the one thing to do now.

## Data and privacy
No tables change. The water table stays, with old rows kept; the app no longer reads or writes it.

## Edge cases
- No weigh-in yet: the Weight tile shows a dash and "Tap to log".
- Coach-set targets: the ring card still says "Targets set by your coach".

## Out of scope
Other pages (steps 2 to 5: T-276 to T-279). Water reminder alert (T-280).

## Tests
| Criterion | Test file |
|---|---|
| 3 | `src/log/eatenToday.test.tsx`, `src/targets/TargetsFood.test.tsx` |
| 4 | `src/log/kindWeek.test.tsx`, `src/log/FoodLog.test.tsx`, `src/log/bentoTiles.test.tsx` |
| 5 | `src/shortcuts.test.ts` |
| 6 | `src/madeForYou.test.tsx` |
| 1, 2 | Screens checked by eye in light and dark; CSS only |
