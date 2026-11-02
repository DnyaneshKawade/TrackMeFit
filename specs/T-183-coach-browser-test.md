# T-183: Browser test for a coach and a client

Status: built
Task: [T-183](../tasks/TASKS.md)

## Problem
Coach screens had unit tests only. In browser tests each account had its own stores,
so a coach and a client could never meet.

## Acceptance criteria
1. Given a coach's code, when a client enters it and agrees to share, then the coach's list shows that client.
2. Given a linked client logged breakfast, when the coach opens them, then the food stats show it, in words about the client.
3. Given the coach saves targets for the client, when the client signs in, then the food log shows those targets.
4. Given the coach's client page, when it opens, then the back button shows one arrow, not two.
5. Given a client sends a weekly check-in, when the coach replies and makes a workout plan, then the client sees the reply and the plan.

## Rules and reasons
- The browser test harness now keeps one shared world in memory (`e2e/harness/world.ts`).
  Each account keeps its own stores while the page is open; a code links two accounts.
- Found and fixed: the coach's food stats said "your calorie target" and "Set your daily targets".
  The coach read them as their own. They now say "Asha’s calorie target" and "Set Asha’s daily targets".
- Found and fixed: the back button showed "‹ ← All clients". It now shows "‹ All clients", like other back buttons.

## Data and privacy
- No app data changes. The harness is not part of the app build.

## Edge cases
- The harness client list has no weekly numbers, so "Needs attention" is not checked here; unit tests cover it.

## Out of scope
- Messages between coach and client in the browser (each account still has its own chat store).

## Tests
| Criterion | Test file |
|---|---|
| 1–5 | `e2e/app.e2e.ts` |
| 2 | `src/engine/dietStats.test.ts` |
| 4 | `src/coach/ClientView.test.tsx` |
