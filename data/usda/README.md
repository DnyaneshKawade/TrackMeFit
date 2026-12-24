# USDA SR Legacy macros

`sr_legacy_macros.csv`: calories, protein, carbohydrate and fat per 100 g for all 7,793 foods in USDA SR Legacy, made with `scripts/usda/extract_macros.py` from `FoodData_Central_sr_legacy_food_csv_2018-04.zip`.

Public domain (CC0). Citation: U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, 2019. fdc.nal.usda.gov.

Carbohydrate is USDA's "carbohydrate, by difference", which includes fibre.

# USDA Foundation macros

`foundation_macros.csv`: the same columns for the 374 Foundation foods with all four values, made with `scripts/usda/extract_macros.py <folder> data/usda/foundation_macros.csv foundation` from `FoodData_Central_foundation_food_csv_2026-10-29.zip`. Energy falls back to the Atwater values when no plain calorie value is given.

Both tables feed the bulk search list (T-015): `npx tsx scripts/usda/bulk-sql.ts` writes `supabase/migrations/20270104000000_usda_bulk.sql`.
