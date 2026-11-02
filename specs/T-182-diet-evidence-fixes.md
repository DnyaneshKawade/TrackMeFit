# T-182: Diet engine checked against the research

Status: built
Task: [T-182](../tasks/TASKS.md)

## Problem
The diet engine was checked against the 36 rules in the diet research notes
(`diet-engine-evidence.md`, section (b)), as was done for training (T-179).
29 rules match the code, or were parked by DK. Two real gaps were found and fixed here.

## The check
| Rules | Result |
|---|---|
| R1–R3, R9–R15, R17, R20, R22–R24, R26, R28–R31, R36 | Match the code (R22 is stricter: no targets under BMI 17) |
| R16 too-fast loss | Progress warns at more than 1% a week; owners see 3 weeks of it |
| R18, R19, R21, R34, R35 | Parked by DK (T-067 / T-068 later list), or a stuck-only break (T-083) |
| R4–R6 learning window | 21 days of weight, 14 days of food: matches |
| **R7 energy per kg** | **Gap 1, fixed below** |
| R8 blend | Fixed half-way blend, capped at 500 calories; the notes suggest more care, but only as expert opinion. Kept |
| **R25 protein at 65+** | **Gap 2, fixed below** |
| R27 higher protein for lifters | Not built; optional, expert opinion only |
| R32 protein with each meal | The meal plan already puts a protein food in each main meal |
| R33 waist rule for pace | Not built; the waist only shows a note. Pace by BMI is the safer side |

## Acceptance criteria
1. Given someone in the first 4 weeks of eating less, when the burn is learned, then each kg lost counts as about 5,000 calories, not 7,700.
2. Given weight going up, or a cut start that is not known, when the burn is learned, then the 7,700 rule stays.
3. Given someone 65 or older, when protein is set, then it is at least 1.2 g per kg of body weight, even from BMI 25.
4. Given kidney disease, when protein is set, then the 0.8 g per kg limit still comes first.

## Rules and reasons
- Gap 1: early weight loss is mostly water and glycogen (Heymsfield 2012: about 4,860 calories per kg at week 4).
  Counting 7,700 made the learned burn too high, so the goal level stayed too high.
- Gap 2: older people lose muscle more easily (PROT-AGE, ESPEN 2019). The BMI-25 weight rule could drop them near 1.1 g per kg.
- The person sees: "You are 65 or older. So protein is at least 1.2 g per kg of your weight. This helps keep muscle."

## Data and privacy
- No new tables or columns. Age comes from the birth date already saved.

## Edge cases
- The one-time "We now know your body" win (T-150) has no cut start. It keeps the 7,700 rule; the weekly check uses the better number.

## Out of scope
- R8, R27 and R33, for the reasons above.

## Tests
| Criterion | Test file |
|---|---|
| 1–2 | `src/engine/steps.test.ts` |
| 3–4 | `src/engine/nutrients.test.ts` |
