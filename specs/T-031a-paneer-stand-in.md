# T-031a to T-031e: Dishes with stand-in values

Status: built
Task: [T-031a to T-031e](../tasks/TASKS.md)

## Problem
Paneer is not in USDA and no paneer label has been added yet (T-031).
So 192 paneer dishes were hidden, and "paneer tikka" found only a packet mix.
DK chose to use a similar cheese for now (2 Nov 2026). The meal plan already does this.

## Acceptance criteria
1. Given paneer has no label yet, when dishes are built, then paneer dishes use queso fresco and are marked as estimates.
2. Given a paneer label arrives, when dishes are built, then paneer dishes use it and are no longer estimates.
3. Given a dish made with stand-in paneer, when its source is shown, then it is a close estimate, not checked.
4. The SQL file holds the same stand-in rows as the bundled list, and adds them only to a loaded foods table.
5. In a real browser, "paneer tikka" finds Paneer tikka (tandoor), without the "Checked" badge.
6. (T-031b) Given jaggery, poha, millets and other label foods have no label yet, when dishes are built, then they use a close USDA food and name it.
7. (T-031c) Given khoya has no label yet, when dishes are built, then it is buffalo milk with the water cooked off.
8. (T-031d) Given methi, gourds, makhana and 12 more have no label yet, when dishes are built, then they use a close USDA food.
9. (T-031e) Given syrups and dried prawns have no label yet, when dishes are built, then they use a close USDA food. Papad uses its USDA entry.

## T-031b: the other stand-ins
DK asked to combine similar work (2 Nov 2026). Each pick is close in calories and macros.
All live in `src/food/indian/standIns.ts`.

| Waiting on a label | Stand-in from USDA |
|---|---|
| Jaggery | Brown sugar |
| Poha | White rice, raw |
| Ragi flour | Millet flour |
| Samak, foxtail, little, pearl and kodo millet | Millet, raw |
| Horse gram | Moth beans |
| Roasted gram, sattu | Chickpeas, raw |
| Soya chunks | Defatted soy flour |
| Vermicelli | Dry pasta |
| Whey protein | Whey protein isolate |
| Matta rice | Brown rice |
| Khoya (T-031c) | Buffalo milk, 4.4 times, with the water cooked off |

Khoya: 1 kg of buffalo milk makes about 225 g of khoya. So khoya is 4.4 times the milk, about 427 calories per 100 g.
Dry milk powder was too far off (496 calories, little fat).

## T-031d: greens, gourds and more
| Waiting on a label | Stand-in from USDA |
|---|---|
| Methi leaves | Spinach, raw |
| Malabar spinach | Vine spinach (basella) |
| Gongura | Dock (also a sorrel) |
| Parwal, tindora, snake gourd, kantola, tinda | Towel gourd, raw |
| Gavar | Green beans |
| Raw mango, raw papaya | Mango, papaya |
| Amla | Gooseberries |
| Makhana | Lotus seeds, dried |
| Black rice | Brown rice |
| Malt drink powder | Malted drink mix powder |

91 more dishes appear, so 206 waiting became 115. Migration `20261226000000_greens_gourds_dishes.sql`.

## T-031e: syrups, dried prawns and papad
| Waiting on a label | Stand-in from USDA |
|---|---|
| Rose, nannari, hazelnut and blue curacao syrups | Grenadine syrup (mostly sugar) |
| Dried prawns | Raw shrimp, 3 times, with most water gone (about 255 calories, 60 g protein) |
| Papad | USDA has "Papad" itself, so it is no longer a label food |

19 more dishes appear, such as rose milk, falooda and masala papad. Migration `20261227000000_syrup_papad_dishes.sql`.

Left waiting: schezwan sauce (USDA chilli sauces have far less oil), baby corn and raw jackfruit (USDA has only the ripe or sweet kind, 2 to 3 times the calories), banana flower, curry leaves, sauces, syrups and rare regional foods.

## Rules and reasons
- Paneer takes USDA "Cheese, fresh, queso fresco" (fdc 172223) until label values arrive.
- A dish using a stand-in has `source_id` like `standIn:paneer+jaggery|tmf:dish:x`.
- The amount screen names them: "A close guess. Paneer and jaggery numbers come from similar foods for now."

## Data and privacy
- No new columns. `source_id` carries the stand-in mark, so the database search keeps it.
- Migration `20261222000000_paneer_dishes.sql` upserts the 171 dishes into `public.foods` when it already has rows.
- `data/export/foods.csv` is regenerated with `npm run export-foods`.

## Edge cases
- 21 paneer dishes still wait on another label ingredient, such as khoya or jaggery.
- An empty foods table stays empty, so the app keeps its bundled list.

## Out of scope
- Other label ingredients (jaggery, khoya, poha and the rest).
- The meal plan's own paneer stand-in, which already works.

## Tests
| Criterion | Test file |
|---|---|
| 1-2 | `src/food/indian/database.test.ts` |
| 3 | `src/food/trust.test.ts` |
| 4 | `src/food/exportFoods.test.ts`, `src/db/foodSearch.test.ts` |
| 5 | `e2e/app.e2e.ts` |
| 6 | `src/food/indian/database.test.ts`, `src/food/exportFoods.test.ts` |
| 7 | `src/food/indian/database.test.ts`, `src/food/exportFoods.test.ts` |
| 8 | `src/food/indian/database.test.ts`, `src/food/exportFoods.test.ts` |
| 9 | `src/food/indian/database.test.ts`, `src/food/exportFoods.test.ts` |
