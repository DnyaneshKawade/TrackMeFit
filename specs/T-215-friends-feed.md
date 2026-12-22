# T-215: Friends' feed with cheers

Status: built
Task: T-215 (part of the T-210 plan)

## Why
Strava and FITTR keep people coming back with a feed of friends' workouts and kudos.
Our friends could only open one friend at a time. Nothing pulled them back.

## What people see
- Friends shows "Friends’ workouts": workouts of everyone they follow, newest first.
- Each card shows the friend's first letter, name, workout name, day, set count and up to 3 exercises.
- A 👏 button cheers the workout with one tap. A second tap takes it back. The count shows next to it.
- "Cheers for you" lists the last 5 people who cheered your workouts.
- "Show older" loads 20 more.
- With nobody followed, a short line says what will show.

## Rules
- Only allowed follows show in the feed, and only they can cheer.
- Skipped and empty workouts never show.
- Friends still see workouts only, never food, weight or photos.
- The friends switch (T-187) turns off the feed and cheers too.

## Acceptance criteria and tests
1. The feed lists allowed friends' workouts, newest first, skipping empty and skipped ones. `src/db/friendFeed.test.ts`, `src/friends/friends.test.tsx` test 5.
2. Cheer and un-cheer work, and the owner sees who cheered. `src/db/friendFeed.test.ts`, `friends.test.tsx` test 6.
3. People who are not allowed can't read or cheer. `src/db/friendFeed.test.ts`.
4. The feature switch blocks it. `src/db/friendFeed.test.ts`.
5. With nobody followed, the empty line shows. `friends.test.tsx` test 7.
6. The browser test cheers a friend's workout and the friend sees it. `e2e/app.e2e.ts`.

## Data
New table `workout_cheers` (session, cheerer), with RLS on and no direct access.
RPCs `friend_feed`, `cheer_workout`, `my_cheers`. Migration `20261229000000_friend_feed.sql` runs on merge.
