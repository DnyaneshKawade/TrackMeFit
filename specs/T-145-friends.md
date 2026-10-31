# T-145: Friends

Status: built
Task: [T-145](../tasks/TASKS.md)

## Problem
Training with friends keeps people coming back. Today the only way to show a workout is to share it as text (T-121).

## Acceptance criteria
1. Given a friend code, when someone enters it, then they ask to follow; workouts show only once the person allows it, without notes or skipped days.
2. Given an ask, when the person says no, then it is removed; either person can end a link; codes and links are in "Download my data".
3. Given the Friends screen, when a person shares their code or enters a wrong one, then they see what happened in plain words.
4. Given an allowed friend, when the follower opens them, then they see each workout with its sets, can page back, and can unfollow.
5. Given the Workouts screen, when friends are on, then a Friends button shows.

## Rules and reasons
- Following is one way. Two people who want to see each other both follow.
- Friends see workouts and a first name only. Never food, weight, body size, photos or notes.
- Codes have 8 letters and digits, without 0, O, 1 or I, so they are easy to read out.

## Data and privacy
- Migration `20261218000000_friends.sql`: tables `friend_codes` and `friend_links`, read and written only through functions.
- Deleting an account removes its code and links.
- The privacy page lists friend codes and who can see workouts.

## Edge cases
- Asking twice changes nothing. Your own code says "This is your own code."
- A coach link does not make anyone a friend.

## Out of scope
- Likes, comments and a shared feed.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/db/friends.test.ts` |
| 3 to 5 | `src/friends/friends.test.tsx` |
