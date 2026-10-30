# T-034: Review oil and sugar in greens and juices

Status: built
Task: [T-034](../tasks/TASKS.md)

## Problem
An old energy check was too strict for light foods. Some leafy-green and juice
recipes may have got extra oil or sugar just to pass it. That makes them look
richer than a home cook makes them.

## Acceptance criteria
1. Given a home leafy-green dish (saag, shak, haak, xaak, saga, greens, fern),
   when it is computed, then oil, ghee and butter are at most 6% of the solid
   ingredients.

## How the review was done
- Every dish with oil, ghee, butter, sugar, jaggery or honey was computed with
  and without those items. 26 dishes passed the old strict check only because
  of them.
- Each one was read by hand. Four greens had more oil than a home kitchen uses:
  - Pat shak: 20 g → 12 g oil for 200 g jute leaves.
  - Lingri sabzi: 42 g → 25 g oil for 400 g fern.
  - Kashmiri haak: 35 g → 28 g oil for 500 g greens.
  - Monji haak: 30 g → 25 g oil for 450 g vegetables.
  Cooked weights drop by the same grams.
- Juices and drinks: every sugared drink says "with sugar" in its name, or is
  sweet by nature (sharbat, mojito, gola). Amounts match street and home
  recipes, so none changed.
- Other dishes on the list (karela fry, pickles, rasam with ghee) use normal
  amounts.

## Out of scope
Dhaba and restaurant versions, which are meant to be rich. Thalis and plates.

## Tests
| Criterion | Test file |
|---|---|
| 1 | `src/food/indian/database.test.ts` (keeps fat in leafy-green dishes at a home-kitchen level) |
