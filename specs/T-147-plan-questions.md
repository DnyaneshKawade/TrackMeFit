# T-147: Two setup questions

Status: built
Task: [T-147](../tasks/TASKS.md)
Study: `reviews/keep-people-coming-back.md`. Making your own "when" and "if" plan helps people keep a habit.

## Problem
People who decide when they will log, and what they will do after a slip, keep going more often.

## Acceptance criteria
1. The Food habits step asks "When will you log your food?" with 3 choices.
2. It also asks "If you miss a day, what will you do?" with 3 choices. Both answers are saved.
3. Both are optional. Setup moves on without them.
4. The database keeps both answers and refuses other values. Only the person can change them.
5. "Your details" shows both answers.
6. After 2 quiet days, the kind note uses their own plan, like "No stress. You said you would log your next meal."

## Rules and reasons
- When to log: right after each meal, once at night, or the next morning.
- After a missed day: log my next meal, start fresh the next day, or add the missed day from memory.
- Reminders (T-100) will use "When will you log" later.

## Data and privacy
- Migration `20261201000000_plan_questions.sql`: `profiles.log_time` and `profiles.slip_plan`, both text and nullable, with a check on the values.
- The existing profile rules apply: the person reads and writes; their coach reads.

## Edge cases
- Old profiles have no answers: they show "Not given", and the kind note stays as before.

## Out of scope
Sending reminders (T-100).

## Tests
| Criterion | Test file |
|---|---|
| 1-3 | `src/profile/Onboarding.test.tsx` |
| 4 | `src/db/planQuestions.test.ts` |
| 5 | `src/profile/summary.test.ts`, `src/profile/profile.test.ts` |
| 6 | `src/engine/welcomeBack.test.ts` |
