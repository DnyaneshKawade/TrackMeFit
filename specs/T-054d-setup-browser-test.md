# T-054d: Browser test for setup, and clearer plan words

Status: built
Task: [T-054d](../tasks/TASKS.md)

## Problem
A browser test walked through all 7 setup steps. Two lines on the plan screen were unclear.
It gave a healthy range of 48 to 58 kg, then said protein used "a healthy weight (64 kg)".
It said "Your usual day is about 1,070 calories. That is less", without saying less than what.
After skipping setup, "Suggest targets and meals" in Your details showed "NaN" for every number.

## Acceptance criteria
1. Given a person above BMI 25, when the plan explains protein, then it names the weight and says it is their weight at BMI 25.
2. Given a usual day below, above or near the burn, when the plan shows, then the note says it is compared with the calories burned.
3. Given a new account in a browser, when they finish setup and start the plan, then Today uses the plan's calories and First steps shows 2 of 5.
4. Given that account, when they take the suggested training plan and log a workout from it, then the summary shows the weight lifted.
5. Given a new account, when they add today's weight, an earlier weight and a waist size, then Progress lists both weigh-ins and the waist.
6. Given someone who skipped setup, when they open Your details, then Suggestions names the missing answers and opens those steps, and only then suggests.

## Rules and reasons
Protein is worked out on the weight at BMI 25 for people above it, so body fat does not raise it. The words now say so.

## Data and privacy
No new tables or columns. No migration.

## Out of scope
The suggested meal plan from setup (covered in T-054c from the Food tab).

## Tests
| Criterion | Test file |
|---|---|
| 1 | `src/engine/nutrients.test.ts` |
| 2 | `src/profile/profile.test.ts` ("says what the usual day is compared with") |
| 3 | `e2e/app.e2e.ts` ("finishes setup and starts the plan it makes") |
| 4 | `e2e/app.e2e.ts` ("takes a suggested training plan and logs its first workout") |
| 5 | `e2e/app.e2e.ts` ("weighs in for today and an earlier day") |
| 6 | `src/profile/summary.test.ts` (T-054d 1), `e2e/app.e2e.ts` ("Your details asks for the missing answers") |
