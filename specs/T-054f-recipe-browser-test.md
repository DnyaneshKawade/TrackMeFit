# T-054f: Browser test for recipes, and cooked foods weighed as eaten

Status: built
Task: [T-054f](../tasks/TASKS.md)

## Problem
A browser test of "New recipe" found two problems.
"toor dal" in a recipe showed a dal packet first, and dry toor dal fifth. A recipe is weighed raw.
Boiled toor dal said "Weigh it raw". 388 USDA foods named boiled, roasted or cooked were marked raw.
Someone could weigh a bowl of boiled dal and log nearly 3 times the calories.

## Acceptance criteria
1. Given a recipe ingredient search, when raw and packed foods match, then raw foods come first in search order.
2. Given a USDA food named boiled or roasted, when the list is built, then it is weighed as eaten, unless it says dry.
3. In a real browser: boiled toor dal says "Cooked weight", and a recipe of toor dal and ghee logs one serving.

## Rules and reasons
- Cooked words: cooked, boiled, roasted, fried, stewed, baked, steamed, grilled, braised, broiled, poached, scrambled, toasted, microwaved, simmered.
- ", dry" wins, so "Buckwheat groats (kuttu), roasted, dry" stays raw.

## Data and privacy
- Migration `20261225000000_cooked_usda_foods.sql` sets `state = 'cooked'` for the 388 foods.
- `data/export/foods.csv` is regenerated.

## Out of scope
- Food search outside recipes keeps its order.

## Tests
| Criterion | Test file |
|---|---|
| 1-2 | `src/food/search.test.ts` |
| 3 | `e2e/app.e2e.ts` |
