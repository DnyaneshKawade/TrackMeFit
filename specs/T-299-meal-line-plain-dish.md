# T-299: One-line meal box picks the plain dish

Status: built
Task: [T-299](../tasks/TASKS.md)

## Why
"2 roti, dal, aloo sabzi" picked "Dal chawal (plate)" and "Puri with aloo sabzi (plate)": 1,205 calories instead of about 500. "toor dal" picked a chutney. Plain words picked combo plates, because any food with the word in an amount label came first.

## What
Matches for each part of the line are ordered by:
1. an amount named like the unit ("1 katori"), when one is given;
2. the everyday dish for plain words with raw or packed matches (rice, chawal, toor dal, chana dal, egg, milk, chai, coffee, paratha, dosa, maggi);
3. a name with every word said;
4. not a combo the person didn't ask for (plate, thali, "+", "X with Y" when they said Y);
5. not dry or flour, unless said;
6. fewest extra words before any comma;
7. a food with an amount, then a cooked food, then search order.

The everyday dish is added to the choices even when search didn't return it.

## Acceptance criteria and tests
| # | Criterion | Test |
|---|---|---|
| 1 | "dal" and "aloo sabzi" skip combo plates | src/food/mealLine.test.ts T-299 1 |
| 2 | "dal chawal" still gets the plate | T-299 2 |
| 3 | "toor dal" is a dal, not a chutney | T-299 3 |
| 4 | Every word said is in the name; dry foods lose | T-299 4 |
| 5 | "rice" is steamed rice | T-299 5 |
