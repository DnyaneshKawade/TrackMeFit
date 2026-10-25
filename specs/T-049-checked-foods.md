# T-049: Checked badge and one entry per food in search

Status: built
Task: [T-049](../tasks/TASKS.md)

## Problem
Search shows where a food comes from, but not whether its numbers are trusted. The same food also shows many times: one row per pack size, or once as our dish and once from USDA.

## Acceptance criteria
1. Lab tables and our own recipes are checked; pack labels, people's own foods and AI guesses are not.
2. A pack label whose calories don't match its protein, carbs and fat says so.
3. The same food from two sources shows once, keeping the better source in the first place.
4. Packs of one product show once; different numbers or brands stay apart.
5. Search shows the source, a "✓ Checked" badge for checked foods, and each pack once.
6. The amount screen says where the numbers come from.

## Rules and reasons
- Checked: USDA, Indian food tables (IFCT, INDB) and our own dishes. Their numbers come from labs or worked recipes.
- Not checked: Open Food Facts labels, own foods and AI guesses. Anyone can enter them.
- "Same food" means the same name and brand, calories within 2% and protein, carbs and fat each within 1 g per 100 g.
- The kept entry: own food, then our dish, then lab tables, then pack labels. Then the one with more portions.
- Nothing is merged in the data. Repeats are only hidden in the search list, so barcodes and recent foods still find every record. ODbL data stays separate.

## Data and privacy
- No database change.

## Out of scope
- Removing repeats from the database itself.

## Tests
| Criterion | Test file |
|---|---|
| 1-4 | `src/food/trust.test.ts` |
| 5-6 | `src/log/foodBadge.test.tsx` |
