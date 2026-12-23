# T-217: Badge shelf on Progress

Status: built
Task: T-217 (part of the T-210 plan)

## Why
Wins (T-148) show once as a note and then are gone.
Badges stay, so people can see what they have built. Locked ones show the next small goal.

## What people see
- Progress has a "Badges" card with a count, like "5 of 12".
- 12 badges: first meal, full week, first workout, 10, 25, 50 and 100 workouts,
  10 weigh-ins, 2, 5 and 10 kg toward the goal, and a won challenge.
- Earned badges come first, in colour. Locked ones are grey.
- A tap on a badge says "“Full week” earned. Well done!" or "Not yet. Log your first meal."

## Rules
- A pure engine (`src/engine/badges.ts`) works out badges from the data. Each has a line on how to earn it.
- Kg badges use the average weight, so one odd morning doesn't count.
- Earned badges are also kept on the phone per person, so a badge never disappears.
- Reads are small: first food day, 120 days of food, the workout count, and one row for a won challenge.

## Acceptance criteria and tests
1. Badges follow workouts, food, weigh-ins, goal weight and challenges. `src/engine/badges.test.ts` 1 to 7.
2. The shelf shows all locked for a new person, with how to earn each. `src/progress/badges.test.tsx` 8.
3. Earned badges come first, and a tap shows the earned line. `src/progress/badges.test.tsx` 9.
4. A badge stays once earned. `src/progress/badges.test.tsx` 10.
5. Badges are kept per person on a shared phone. `src/progress/badges.test.tsx` 11.
