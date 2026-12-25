# T-290: Coach group board

Status: built
Task: T-290 (study gap C7, trackmefit-notes/coach-platform-study-dec-2026.md)

## What
- Client, Your coach card: a "Group board" switch, off until they turn it on. Members see the coach's clients who joined, ranked by habit days in the last 7 days. Their own row says "You".
- Coach, Clients tab: the same board of clients who joined.

## Privacy and kindness
- Joining is the client's own choice, and they can leave at any time. Only members (and the coach) see the board.
- Only first names and habit days show. Never body weight, photos or food.
- Habit days count effort, not results, so a person with a slow start is not shamed by a number on the scale.

## Why people come back
Social proof and friendly company (group programs keep people longer; Look AHEAD and DPP group arms). Trigger: seeing the group's days. Action: tick today's habit. Reward: moving up. Investment: being part of the group.

## Acceptance criteria
1. Members see a board of habit days, first names only, most days first. Test: src/db/coachGroups.test.ts 1.
2. A client who has not joined sees nothing and is not shown. Test: coachGroups.test.ts 2.
3. Only the client can join or leave; strangers get nothing. Test: coachGroups.test.ts 3.
4. The client chooses to join, then sees the board with "You". Test: src/coach/groupBoard.test.tsx 4.
5. The coach sees who joined. Test: groupBoard.test.tsx 5.
