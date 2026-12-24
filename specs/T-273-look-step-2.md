# T-273: Look, step 2 (Progress, Me, Workouts)

Status: built
Task: [T-273](../tasks/TASKS.md)

## Problem
After the Today refresh (T-268), other screens looked plainer. DK asked for a "world's best" feel.

## Acceptance criteria
1. Progress shows today's weight as a big number that counts up.
2. Me opens with a round letter picture and the person's name in large type.
3. Fewer words: the details card and the empty plan line are shorter.

## Rules and reasons
- Calm Clinic colours kept (Ocean blue on Pearl grey, white cards). No motion when the phone asks for less.

## Data and privacy
- No data change.

## Out of scope
- The Ask button and screen (other thread).

## Tests
| Criterion | Test file |
|---|---|
| 1 | src/ui/countUp.test.tsx (count-up), screenshots |
| 2-3 | src/account/Account.test.tsx, src/training/Workouts.test.tsx |
