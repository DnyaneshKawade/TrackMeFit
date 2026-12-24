# T-015: USDA bulk foods in search

Status: built
Task: [T-015](../tasks/TASKS.md)

## Problem
Search had only 1,461 USDA foods, the ones we gave Indian names. People looking for kale, quinoa flakes or a fish we don't list found nothing. USDA SR Legacy and Foundation hold thousands more plain foods, free to use (public domain).

## Acceptance criteria
1. Given the USDA tables, when the bulk list is made, then generic foods are kept, and fast food, restaurant meals, baby foods, US brand products and foods already in our list are left out.
2. Given the same food in Foundation and SR Legacy, then Foundation's newer values win; each food carries `source` usda and its `state`.
3. Given the migration, then the database holds over 4,000 bulk foods that anyone can read and nobody can change, with none repeating ours.
4. Given a search, then the new foods are found, and our Indian dishes and named foods still come first.

## Rules and reasons
Bulk rows rank 30 points lower in `search_foods`. An exact USDA name (100) still beats a weak match (60 or less), but our names win at the same level or one step lower.

## Data and privacy
- Migration `20270104000000_usda_bulk.sql`, made by `scripts/usda/bulk-sql.ts` from `data/usda/sr_legacy_macros.csv` and `data/usda/foundation_macros.csv`.
- Table `usda_foods` (same shape as `foods`), public read, no writes through the API. Added to the `food_search` view with rank 4.
- About 5,000 rows and 6.5 MB with its index, against the 500 MB free limit.
- No personal data.

## Edge cases
- Foundation foods that give energy only by Atwater factors use those.
- The app's bundled offline list is unchanged, so the download size stays the same.

## Out of scope
USDA household portions, FNDDS survey foods and US branded foods.

## Tests
| Criterion | Test file |
|---|---|
| 1–2 | src/food/usdaBulk.test.ts |
| 3–4 | src/db/usdaBulk.test.ts |
