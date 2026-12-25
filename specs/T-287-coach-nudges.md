# T-287: Automatic coach messages

Status: built
Task: T-287 (study gap C4, trackmefit-notes/coach-platform-study-dec-2026.md; DK: "it should be cake walk for coaches to coach people")

## What
On the Clients tab, "Automatic messages" has four rules a coach can switch on, each with words they can change:
- Welcome: once, the morning after a client joins.
- No food logged: after 2 days with no food.
- No workout: after 4 days with no workout (only for clients who plan workouts).
- No weigh-in: after 7 days with no weigh-in.

Each morning at 10 am India time the server sends the message in the coach's name, with the client's first name.

## Limits (kind to clients, no spam)
- One automatic message a day to a client at most, the most important rule first.
- None if the coach wrote to the client in the last 20 hours.
- The same rule at most once a week; a welcome only once.
- Ended links get nothing. Only the server can run it.

## Why people come back
Trigger: a kind message from their coach when they slip. Action: log one meal. Reward: the coach notices. Investment: the coach relationship.

## Acceptance criteria
1. A coach keeps their own rules; nobody else can see them. Test: src/db/coachNudges.test.ts 1.
2. One message a day in the coach's name with the first name, most important rule first. Test: coachNudges.test.ts 2.
3. Skips when the coach wrote in the last 20 hours, or the rule doesn't fit. Test: coachNudges.test.ts 3.
4. The same rule at most once a week; a welcome only once. Test: coachNudges.test.ts 4.
5. A rule switched off or an ended link sends nothing; only the server may run it. Test: coachNudges.test.ts 5.
6. Four rules in server order, off until turned on. Test: src/engine/coachNudges.test.ts 6.
7. Fills the first name and checks the words. Test: coachNudges engine test 7.
8. The coach turns a rule on and changes its words. Test: src/coach/autoMessages.test.tsx 8.

## Setup note
The morning timer uses pg_cron. The migration schedules it only where pg_cron is switched on (see docs/phone-alerts-setup.md). Until then nothing is sent.
