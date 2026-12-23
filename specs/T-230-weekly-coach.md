# T-230: The weekly coach (coach part 1)

Status: built
Task: [T-230](../tasks/TASKS.md)
Plan: parts C1 and C2 of the coach plan (DK, 23 Dec 2026: "make ai coaching better, almost like a human research based coach").

## Problem
The app has strong engines for food and training, but each decides alone. The weekly check-in (energy, sleep, mood, diet, training) was only for people with a human coach, and no engine read it. A good coach asks every week, looks at everything together and changes one thing, with a reason.

## Acceptance criteria
1. Given a person with no coach, when they open Progress, then they see "Your weekly check" with six scores (energy, sleep, mood, sticking to the food plan, training, feeling full) and no question for a coach.
2. Given a saved check this week, then the app shows ONE change with a title, a reason, a small habit for the week and a "Why?" card (what studies say, how sure, study names).
3. Given weight falling over 1% a week while losing, then the change is "Slow down a little", and one tap adds 150 calories to the target.
4. Given food logged on fewer than 4 of 7 days, or the plan scored 2 or less two weeks running, then the change is "Make the plan easier to follow" and calories stay the same.
5. Given feeling full and energy both 2 or less two weeks running while losing, then the change is "Think about a diet break".
6. Given sleep 2 or less two weeks running, then the change is "Sleep and rest first"; calories stay the same when losing.
7. Given under half of 3+ planned workouts and training scored 2 or less, then the change is "Try fewer training days".
8. Given a change that keeps calories the same, when the Food tab's weekly step would step down, then it holds and says why.
9. Given a person with a coach, then the check also asks "Anything you need from your coach?", and the coach's reply shows under it.
10. Given a check from before this change (no hunger answer), when they change answers, then they must pick feeling full.

## Rules and reasons
Order of care, as a coach would: safety (too-fast loss), then following the plan, then hunger and tiredness, then sleep, then training days, else "Keep going". Only one change a week. The habit comes from the weakest score; sleep wins ties. Research per rule is in `src/engine/evidence.ts`. Nothing changes the target without a tap.

## Data and privacy
- `check_ins.hunger` (smallint 1 to 5, null for older rows), migration `20261231000000_check_in_hunger.sql`.
- Same RLS as before: the person writes their own rows; their active coach reads them; nobody else. Already in `person_data`.

## Edge cases
No weigh-ins: no pace rule. No check this week: just the form. Offline load: the form still shows. Older rows without hunger never count as hungry.

## Out of scope
Training engine reading sleep (the card says to keep sets; the engine still decides), months plan, 30-minute workouts, "Ask the coach" (plan parts C4, C5, C7).

## Tests
| Criterion | Test file |
|---|---|
| 1, 2, 3, 4, 9, 10 | `src/coach/weeklyCoach.test.tsx` |
| 3 to 7 | `src/engine/coach.test.ts` |
| 8 | `src/profile/profile.test.ts` (6b) |
| data | `src/db/weeklyCoach.test.ts`, `src/coach/checkIns.test.ts` |
