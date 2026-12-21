# T-200: Targets follow the meal plan

Status: built
Task: [T-200](../tasks/TASKS.md)

## Problem
DK: when the person changes their meal plan, the macros should update. DK chose "targets follow plan": the daily targets should match the edited plan. Before, the plan's totals changed but the targets stayed the same.

## Acceptance criteria
1. Given a saved plan whose totals differ from the targets, then the Food tab offers them as targets; "Use these targets" saves them.
2. Given the offer, when the person taps "Keep my targets", then the targets stay.
3. Given a plan within 50 calories and 5 g of each macro, then nothing is offered; otherwise the rounded totals are offered.
4. Given no targets yet, then the plan's totals are offered; an empty plan offers nothing.

## Rules and reasons
- The app only offers. Targets change only on "Use these targets" (CLAUDE.md: targets are set by the person or coach).
- Saved as set by hand (`source: manual`), so weekly calorie steps stop, as for other own choices (T-047).
- Training days are kept.
- "Your new meal plan comes to 2,210 calories, 132 g protein, 250 g carbs and 71 g fat. Use these as your daily targets?"

## Data and privacy
- No new tables or columns. Saves a new row in the targets table, as the targets form does.

## Edge cases
- Values are kept inside the targets form limits.
- The calorie floor card still warns if the plan is below the floor.

## Out of scope
- A coach editing a client's plan (the coach sets the client's targets directly).

## Tests
| Criterion | Test file |
|---|---|
| 1–2 | `src/log/PlanEditor.test.tsx` |
| 3–4 | `src/targets/planTargets.test.ts` |
