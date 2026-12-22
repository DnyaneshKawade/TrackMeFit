# T-203: Catch up on plan days not logged

Status: built
Task: T-203 (part of the T-210 plan)

## Why
People with a meal plan often eat it but forget to log.
Missing days make the weekly check less sure. A catch-up takes two taps.

## What people see
- On today's Food tab, if a plan day in the last 3 days has nothing logged, a card says:
  "You didn’t log Sunday and Tuesday. Ate the plan? Open the day and tap “Ate the whole plan”."
- One button per day opens that day. "Not now" hides the card until tomorrow.

## Rules
- Only days on or after the plan was saved count.
- Nothing is logged for the person. They still tick the plan themselves, as people underreport.
- One read of 3 days of food.

## Acceptance criteria and tests
1. Finds up to 3 missed days from the plan start. `src/log/missedDays.test.tsx` 1, 5.
2. Names the days in plain words. `src/log/missedDays.test.tsx` 2.
3. A button opens the day. `src/log/missedDays.test.tsx` 3.
4. "Not now" hides it for the day. `src/log/missedDays.test.tsx` 4.
