# T-267: Next up on Today

Status: built
Task: [T-267](../tasks/TASKS.md)

## Problem
Today shows many cards at once. A good coach says the one thing to do now. Usual meals could only be logged from inside Add food, so a daily lunch still took several taps.

## Acceptance criteria
1. Given the morning, then people who weigh in are asked to weigh in, and then breakfast is next.
2. Given a usual meal for that time, then the card names its foods and asks "Your usual lunch?".
3. Given a workout still to do, then it comes up from 4 pm, before dinner time.
4. Given a missed earlier meal, then it is offered after the current one; a full day says so.
5. Given a usual meal card, then "Log it" adds those foods with one tap, and "Something else" opens Add food.
6. Given a workout card, then "Start" opens Workouts; an all-done card has no button.

## Rules and reasons
Meals are due from 5 am, 12 noon and 7 pm. Weigh-ins are asked before 11 am, and only from people who weighed in during the last 14 days. Every card says why in one line.

## Data and privacy
No new data. Reads the last 14 days of the person's own food log once on today's view.

## Edge cases
- No targets or plan: the card still shows meals.
- Offline: a failed add shows the usual error line.

## Out of scope
Learning each person's own meal times.

## Tests
| Criterion | Test file |
|---|---|
| 1–4 | src/engine/nextUp.test.ts |
| 5–6 | src/log/nextUpCard.test.tsx |
