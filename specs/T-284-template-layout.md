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
