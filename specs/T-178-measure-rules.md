# T-178: Measure our own set rules

Status: built
Task: [T-178](../tasks/TASKS.md)

## Problem
Our set rules come from RP's table and research, but none were tested on real users.
RP and Juggernaut tuned theirs on years of user data. We need the same numbers to prove ours work.

## Acceptance criteria
1. Each set decision names the rule that made it, for every branch of the set table, Keep and the top of the range.
2. Given a finished workout's "Changes for next time", when the person applies, keeps or has nothing to change, then one event per decided muscle is saved: rule, sets before, change, stronger or not, and applied.
3. People save events only for their own workouts, once per muscle per workout, and see only their own. The events are in "Download my data".
4. Owners see, per rule, how often it was used and applied in the last 90 days. They also see if the muscle's next workout was stronger, the same or weaker after an applied change.
5. Others cannot read the owners' counts.
6. With no events yet, the owners' page says so.

## Rules and reasons
- A rule that kept sets stood either way, so it counts as applied.
- "How it did" is the muscle's next saved event: stronger, same or weaker than the workout before.
- Counts only. No person is named on the owners' page.

## Data and privacy
- New table `set_rule_events` (migration `20261213000000_rule_events.sql`). It is deleted with the workout or the account.
- The person writes and reads their own rows. Owners read counts through `admin_rules`, never rows.
- Privacy policy: one new line under "Why we keep it". Updated date is now 29 October 2026.

## Edge cases
- Offline: the save fails quietly. It is only a count, so nothing waits on the phone.
- A repeat save for the same workout and muscle is ignored.
- A rule key the admin page doesn't know shows as its key.

## Out of scope
- Changing any rule from the numbers. That needs real users first (T-140b).
- Weight and rep rules, the light week and plateau checks.

## Tests
| Criterion | Test file |
|---|---|
| 1 | `src/engine/setRules.test.ts` |
| 2 | `src/training/nextTime.test.tsx` |
| 3, 4, 5 | `src/db/ruleEvents.test.ts` |
| 4, 6 | `src/admin/ruleCounts.test.tsx` |
