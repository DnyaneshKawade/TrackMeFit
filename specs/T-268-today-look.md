# T-268: Today look, step 1

Status: built
Task: [T-268](../tasks/TASKS.md)

## Problem
DK asked for a look that feels simple, smart and modern, in the chosen Calm Clinic style. Today is the screen people see most, so it goes first.

## Acceptance criteria
1. Given a change in the day's food, then the calorie and macro numbers count up to the new value, the ring and bars fill smoothly, and cards rise in gently.
2. Given motion is off, or the phone asks for less motion, then numbers change at once and nothing moves.
3. Given the meals, then each has its own line icon (sunrise, bowl, cup, moon) in the app's colours, light and dark.

## Rules and reasons
All motion is under half a second. Colours stay Ocean blue on Pearl grey with white cards.

## Data and privacy
No data changes.

## Edge cases
Old phones and tests without `matchMedia` get no motion.

## Out of scope
Other screens, the Ask button (another thread) and glass effects.

## Tests
| Criterion | Test file |
|---|---|
| 1–2 | src/ui/countUp.test.tsx |
| 3 | src/log/FoodLog.test.tsx (meal sections still found by name) |
