# T-284: Every tab uses the template layout

Status: built
Task: T-284

## What
DK said only Today matched the Bento template. Now each tab follows the template's layout too.
- Top bar: the tab's own name (Workouts, Progress, Me), with Ask and the avatar.
- Workouts: a blue Today tile with a Start button, then "This week" and "Plan week" tiles.
- Progress: a blue ring tile with kg to go, today, started and goal. Then the weight chart, and "Average calories" and "Protein days" tiles.
- Add food and a running workout fill the screen, with no top bar or tab bar. Food rows end in a round +.

## Acceptance criteria
1. "This week" counts workouts from Monday to today, leaving out skipped days.
2. The ring shows kg to go and how much of the way is done. It never goes below zero, and it works for gaining too.
3. With no goal, the ring asks for one in its reason.
4. Workouts shows the Today tile and the two number tiles.
5. Progress shows the calorie and protein tiles when food is logged.

## Tests
`src/training/workoutsHome.test.ts` (1), `src/engine/goalRing.test.ts` (2, 3), `src/templateLayout.test.tsx` (4, 5).

## Part 2: every page (DK, 25 Dec 2026: "do it all")

DK approved the 21 drawn pages (artifact "Track Me Fit: every page, drawn before building"). Each page now follows its drawing:

6. Ready-made plans are tiles. The best fit is blue with chips for days, place and who, and a dark "Use this plan". Reasons sit under "See why and the days". Test: `templateLayout.test.tsx` 6, `readyPlans.test.tsx`.
7. Pages inside a tab (Settings, Coach and family, Records, plans, Start a workout) drop the top bar and show a big title. Ask is full screen with Close. Test: `templateLayout.test.tsx` 7, `askBox.test.tsx`.
8. Sign in: hints inside the boxes, choice tiles, dark button. Setup: no top bar, big title, short "Skip". Tests: auth and onboarding tests, e2e sign-up.
9. Workouts: your plan's days as numbered rows (Done, Today, Next, After that); three coloured "Get a plan" tiles. Start a workout: the next day is a blue tile with Start. Tests: `skipDay.test.tsx`, `Workouts.test.tsx`, e2e.
10. Running workout: the clock tile comes first (0:00 until the first set). Tests: `workoutClock.test.tsx`, `workoutDone.test.tsx`.
11. Weekly check starts as a warm tile with Start. Tests: `weeklyCoach.test.tsx`.
12. Me: name tile with goal line, "Your details" is one tile. Settings: Motion and Week count are switches. Tests: `motion.test.tsx`, `kindWeek.test.tsx`, `App.test.tsx`.
13. Records: the month is a tile of rounded squares. Meals are tiles with a dark round +. Food amount shows four coloured number tiles. CSS only.
14. Coach clients: two number tiles (Clients, Need you), each client a tile, Invite last. Test: `Clients.test.tsx` 6 (T-026b).
