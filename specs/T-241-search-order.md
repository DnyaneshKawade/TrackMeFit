# T-241: Search order puts what people eat first

Status: built
Task: [T-241](../tasks/TASKS.md)

## Problem
Searching "roti" showed a packaged roti with no amounts above plain roti, and "2 roti + dal" plates above "Roti with ghee". "egg" showed a fried egg with no amounts. "chicken" showed chicken skin first. People had to scroll for the food they eat.

## Acceptance criteria
1. Given two foods that match a search equally well, then the one with household amounts (1 roti, 1 katori) comes first.
2. Given a word at the start of a food's name and the same word only in another food's alias, then the name match comes first.
3. "roti" and "chapati" show plain roti first; "egg" shows boiled egg first; "chicken" no longer starts with chicken skin.
4. The database search gives the same order as the app's own search.

## Rules and reasons
- A food with amounts is easier to log, so it wins a tie. It does not jump above a better match: "banana" still shows the banana first.
- Plain roti now answers "roti", and boiled egg answers "egg". Chicken skin answers "chicken skin", not "chicken".

## Data and privacy
- Migration `20261231500000_search_order.sql` replaces `search_foods` and updates 7 foods' aliases. No personal data.

## Out of scope
- Adding household amounts to raw USDA foods.

## Tests
| Criterion | Test file |
|---|---|
| 1-3 | `src/food/searchOrder.test.ts` |
| 4 | `src/db/foodSearch.test.ts` |
