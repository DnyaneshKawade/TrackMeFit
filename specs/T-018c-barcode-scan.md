# T-018c: Scan a pack's barcode

Status: built
Task: [T-018c](../tasks/TASKS.md)

## Problem
Packed foods are the slowest to find by name: many brands, many sizes, many spellings. The barcode on the pack names it exactly.

## Acceptance criteria
1. Given Add food, when the person taps "Scan", then they can open the camera (where the phone has a barcode reader) or type the number under the bars.
2. Given a known barcode, then the pack's amount screen opens, ready to log.
3. Given a typing mistake, then the app says so instead of searching. The last digit of every barcode checks the others.
4. Given a pack we don't have, then "Add it as a new food" opens the new food form, and the barcode is saved with it. The next scan finds it.
5. Given the person's own food and a shared food with the same barcode, then their own comes first.
6. Given no connection, then foods on the phone are still found by barcode.

## Rules and reasons
- Free for everyone, no account with any outside service.
- The phone's own reader (`BarcodeDetector`, Chrome on Android) adds nothing to the app's size. iPhones type the number for now.
- Open Food Facts packs stay in their own table (docs/food-data.md rule 2). Lookup reads the `food_search` view.
- A pack can be stored as 12 digits (UPC-A) or 13 with a leading 0; both forms are tried.
- The camera stops as soon as a code is read, or when the screen closes.
- Batch-cooked food was already covered: "New recipe" takes the cooked weight of the whole pot, and you log the grams you eat.

## Data and privacy
- New migration `20261210000000_barcodes.sql`: indexes on barcode for foods, packs and own foods. The app works without it, only slower.
- `custom_foods.barcode` already existed; own foods now fill it.
- Camera pictures never leave the phone.

## Out of scope
- Looking up a pack live on Open Food Facts when we don't have it (needs a server function).
- A scanning library for iPhone.

## Tests
| Criterion | Test file |
|---|---|
| 3, 5, 6 | `src/food/barcode.test.ts` |
| 1, 2, 4 | `src/log/scanFood.test.tsx` |
