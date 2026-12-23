# T-191, T-192: Your usual meal, and patterns in your logs

Status: built
Task: [T-191, T-192](../tasks/TASKS.md)

## Problem
People eat the same breakfast most days, but still search for each food.
People also miss simple facts about their own habits, like eating more on weekends.
Both are free, in-house "smart" features from the study (`trackmefit-notes/free-smart-features.md`). DK picked them on 2 Nov 2026.

## Acceptance criteria
1. Given the same foods for a meal on 3 of the last 14 logged days, when Add food opens for that meal, then it offers them with the newest amounts and says "You had this for breakfast on 3 recent days."
2. Given fewer than 3 such days, or only today, plan ticks or another meal, then no usual meal shows.
3. Given the usual meal, when the person taps "Add all 2 to Breakfast", then both foods are logged to today; once that meal has food today, the offer hides.
4. Given 4 weeks of food, when weekends are 250 calories or more apart from weekdays, then Progress says so, rounded to 50, with how many days it rests on. When one main meal has 10 g or less protein than the best one, it says which meal is lowest.
5. Given 8 weeks of workouts, when half or more of 3 or more skips fall on one weekday, or 4 or more workouts fall on one weekday, then Progress says so.
6. Half-logged days (under 600 calories) and today are left out. With nothing to say, Patterns does not show.

## Rules and reasons
- Patterns state facts only, with no blame and no advice (docs/words.md, T-152).
- Each pattern shows what it rests on, like "From 8 weekend days and 20 weekdays."
- Nothing is logged without a tap.

## Data and privacy
- No database change. Two reads for patterns: 4 weeks of food and 8 weeks of workouts. The usual meal uses the recent foods Add food already loads.

## Edge cases
- A meal with more than 6 foods is not a usual meal.
- Quick adds count by their name.

## Out of scope
Times of day (the log has meals, not clock times), coach view of patterns.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/engine/usualMeal.test.ts` |
| 4, 5, 6 | `src/engine/patterns.test.ts` |
| 3, 4, 6 | `src/log/usualPatterns.test.tsx` |
