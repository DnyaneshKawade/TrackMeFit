# T-216: Challenges, alone or with friends

Status: built
Task: T-216 (part of the T-210 plan)

## Why
FITTR, Strava and HealthifyMe use challenges to bring people back.
A small goal with an end date is easier to keep than "log every day forever".

## What people see
- Progress has a "Challenges" card under the weight chart.
- "+ Join one" lists 5 ready-made challenges:
  - Log food 21 days (in 30 days)
  - 12 workouts in a month (30 days)
  - 3 a week for 4 weeks
  - Weigh in 8 times (in 30 days)
  - One week of food (7 days)
- A joined challenge shows a bar, "5 of 21. 20 days left.", and Leave.
- It counts what the person already logs. Nothing new to tick.
- A won challenge shows 🏆 and "Done: 7 of 7. Well done!".
- An ended one shows where it stopped, with "Start again".
- Friends doing the same one show under it: "Also doing it: Ravi 3/8".
- Friends' other challenges show as "Asha is doing …" with "Join too".

## Rules
- Progress is worked out on the phone by a pure engine (`src/engine/challenges.ts`).
  Each result has a plain-language reason.
- Only the challenge, its dates and the count are saved and shared. Never the food or weight behind it.
- Friends see challenges only through an allowed follow, as with workouts.
- New feature switch "Challenges" (T-187). Off hides the card and the database refuses new joins.
- Challenges that ended over a week ago drop off friends' lists.

## Acceptance criteria and tests
1. The engine counts food days, workouts, weigh-ins and 3-a-week weeks inside the dates only. `src/engine/challenges.test.ts` 1 to 7.
2. People change only their own rows; bad rows are refused. `src/db/challenges.test.ts` 1, 2.
3. Allowed friends see challenges and counts; others see none. `src/db/challenges.test.ts` 3, 4.
4. The person's data holds challenges. `src/db/challenges.test.ts` 5, `src/db/dataRequests.test.ts`.
5. The switch blocks joining and friend lists. `src/db/challenges.test.ts` 6, `src/challenges/challenges.test.tsx` 13.
6. Join, progress, win, friends and leave on screen. `src/challenges/challenges.test.tsx` 8 to 12.
7. In the browser, joining "Weigh in 8 times" after a weigh-in shows 1 of 8. `e2e/app.e2e.ts`.

## Data
Table `challenge_joins` with RLS (own rows), RPC `friend_challenges`.
Migration `20261230000000_challenges.sql` runs on merge.
