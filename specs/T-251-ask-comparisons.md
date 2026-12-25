# T-251: Ask comparison cards

Status: built
Task: [T-251](../tasks/TASKS.md)

## Problem
People ask "roti vs rice" or "bench press vs dumbbell press". Ask had no answer for most of these pairs.

## Acceptance criteria
1. Given two exercises for the same main muscle, when someone asks one vs the other, then Ask says what each does better.
2. Given two common foods or dishes of the same kind, when someone asks one vs the other, then Ask shows both calories and protein.
3. Given a comparison in Hinglish, when it is asked, then the answer is in Hinglish.

## Rules and reasons
- Numbers come from the app's own food and exercise data, so Ask and the food log agree.
- Dishes compare one usual serving each; plain foods compare 100 g each.
- Answers are numbers, so they stay out of search. The questions still match.
- Generated phrasings avoid everyday words like "how much" or "kam". Thousands of repeats split those words' files, and Ask got slow.
- Dish titles changed to "Calories in X", so "protein" stays a strong search word.

## Data and privacy
- No tables or columns. Cards are static files in the app.

## Edge cases
- A pair that clashes with an older card is skipped, so old answers keep working.
- Two dishes with the same serving label show it once.

## Out of scope
- Comparing foods from different groups, like roti vs paneer.

## Tests
| Criterion | Test file |
|---|---|
| 1 | the probe of every card |
| 2 | the probe of every card; `src/ask/askPack.test.tsx` (15) |
| 3 | `src/ask/hinglish.test.tsx` (2) |
