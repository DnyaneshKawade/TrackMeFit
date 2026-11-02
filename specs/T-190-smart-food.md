# T-190: Smart food search, one-line meal and what fits now

Status: built
Task: [T-190](../tasks/TASKS.md)

## Problem
People want to find food by what they need, not only by name.
Big apps charge for this, or send words to an AI company.
DK asked for free-forever features built in house (study: `trackmefit-notes/free-smart-features.md`).

## Acceptance criteria
1. Given "veg snack under 200 calories", when searching, then only veg foods with 200 calories or less in one serving show, fewest calories first, and the screen says what it understood.
2. Given "high protein", when searching, then foods with 20% or more of calories from protein show, most protein per calorie first.
3. Given a plain name like "dal" or "veg biryani", when searching, then search works as before ("veg biryani" still finds Veg biryani).
4. Given "2 roti, 1 katori dal and half plate rice", when reading the line, then it gives three foods with counts 2, 1 and 0.5 and units none, katori and plate. Hindi number words (do, aadha, dedh) work too.
5. Given a unit the food has, when finding grams, then that amount is used; with no unit the food's first amount is used; with grams the grams are used. A guess is marked for checking.
6. Given a meal line in Add food, when the person taps "Add as one meal", checks the foods and taps Add, then every food is logged once to that meal.
7. Given calories and protein left today, when Add food opens, then "What fits now" shows up to 3 foods that fit, with the person's usual foods first and a reason each.
8. What fits now never shows fried foods or sweets, foods the diet leaves out, raw items or unknown packs, or food bigger than the calories left.

## Rules and reasons
- High protein: 20% or more of calories from protein.
- Low fat: 3 g or less per 100 g. Low calorie: 40 calories or less per 100 g (FSSAI and Codex claim rules).
- Calorie and protein numbers apply to one serving: the food's first amount, or 100 g.
- What fits now says "Fits your N calories left." and, when 10 g or more protein is left, "Gives X g of your Y g protein left." Usual foods add "You often eat this."
- Nothing is logged without the person's tap.

## Data and privacy
- No database change, no new table. Everything runs on the phone over the foods it already loads.
- No words leave the phone for smart search or the meal line (the bundled foods are searched).

## Edge cases
- Up to 12 foods in one line. A part with no match says so and is left out.
- A count of 0 or over 1000 is not logged.
- No target set, or a past day: no "What fits now".
- Less than 100 calories left: no suggestions.

## Out of scope
Voice, photos, "like paneer but less fat", meal-type sorting (breakfast or snack).

## Tests
| Criterion | Test file |
|---|---|
| 1, 2, 3 | `src/food/smart.test.ts` |
| 4, 5 | `src/food/mealLine.test.ts` |
| 7, 8 | `src/engine/whatFits.test.ts` |
| 1, 6, 7 | `src/log/smartFood.test.tsx` |
| 1, 6 | `e2e/app.e2e.ts` |
