# T-018d: Look up packs we don't have on Open Food Facts

Status: built
Task: [T-018d](../tasks/TASKS.md)

## Problem
Our list has about 2,000 Indian packs. Open Food Facts has many more.
A scan of a missing pack meant typing the whole label by hand.

## Acceptance criteria
1. Given an Open Food Facts product, then it becomes a pack with name, brand, calories and macros per 100 g, source and state. A serving is added when the pack says its grams.
2. Given a product without calories, then calories come from kJ or the macros. A product with no name, missing macros or impossible numbers is left out.
3. Given a pack we already kept, then it is returned without asking Open Food Facts.
4. Given a new pack, then it is fetched once and kept. A missing one is noted and not asked for again for 7 days.
5. Given a wrong barcode, no sign-in or a failed fetch, then the lookup is refused. A failed fetch is not noted as missing.
6. The function's copies of the barcode check and search words match the app's.
7. Given a scan of a pack we don't have, when Open Food Facts has it, then it opens ready to log, with the credit.
8. Given nobody has it, or the lookup fails, then "Add it as a new food" shows as before.
9. Only the server function reads or writes the list of missing packs.

## Rules and reasons
- Open Food Facts data stays in `off_products`, apart from our own (docs/food-data.md rule 2). The credit shows on the pack.
- Our own foods and our list are checked first. Open Food Facts is asked only when they have nothing.
- The function names the app and a contact, as Open Food Facts asks.
- Only signed-in people can look up packs, so the function can't be used by anyone on the web.

## Data and privacy
- New table `off_misses` (migration `20261214000000_pack_lookup.sql`): barcode and when it was checked. No person is stored.
- New server function `food-pack`. Setup steps: `docs/pack-lookup-setup.md`.
- Found packs are added to `off_products`, which everyone can already read.
- Only the barcode is sent to Open Food Facts, never who scanned it.

## Edge cases
- Offline, or the function not set up yet: "Add it as a new food" shows, as before.
- Open Food Facts slow or down: the lookup stops after 8 seconds and isn't noted as missing.
- The same pack as 12 or 13 digits is found either way.

## Out of scope
- A scanning library for iPhone. Safari has no barcode reader, so iPhones still type the number.
- Searching Open Food Facts by name.

## Tests
| Criterion | Test file |
|---|---|
| 1-6 | `src/food/packLookup.test.ts` |
| 7, 8 | `src/log/packLookup.test.tsx` |
| 9 | `src/db/packLookup.test.ts` |
