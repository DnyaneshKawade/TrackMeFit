# T-042b: Admin Foods page

Status: built
Task: [T-042b](../tasks/TASKS.md)

## Problem
Our food list grows only when we add foods by hand. People find wrong numbers and foods we don't have, and we can't see it. Admins need one page to check shared foods, answer reports and fix numbers.

## Acceptance criteria
1. Given a person shares an own food, when an admin approves it, then it is public with the reviewer recorded; when rejected, it stays private with a note.
2. Given a food looks wrong, when people report it, then each person has one open report per food, sees only their own, and admins close it with a reason.
3. Given a search finds nothing, when it is counted, then only its words are kept, never who searched.
4. Given an admin fixes one of our foods, when saved, then search finds the new name and the log keeps before and after.
5. Given own exercises, when 3 or more people add the same name, then admins see the name and a count only.
6. Given the Foods page, when an admin approves, rejects or closes, then each needs a reason.
7. Given the Foods page, when an admin searches, then only our foods can be changed, not Open Food Facts packs.
8. Given a food from our list, when a person taps "Report a mistake", then they pick what looks wrong and can add details.
9. Given a search with no results, when it stays that way for 2 seconds, then it is counted once.
10. Given My foods, when a person shares a food, then they see "Waiting for our check", the result, and can take the ask back.

## Rules and reasons
- Shared foods get source `community` and a "Checked" badge: "Checked. Shared by a member and checked by our team."
- A person can only ask to share or take the ask back. Only the review function approves (a database trigger checks).
- Approved copies stay in the food list if the person deletes their food. The privacy page says so.
- Admins can't change Open Food Facts packs: that data stays as Open Food Facts has it.

## Data and privacy
- Migration `20261216000000_food_admin.sql`: `custom_foods` gets `share`, `shared_at`, `reviewed_by`, `reviewed_at`, `review_note`; new `food_reports` and `food_search_misses`; `foods` allows source `community`.
- Content admins and owners, with the second step. Every change goes in the admin log.
- Reports are in "Download my data". The admin's id is left out.
- Missed searches keep words only.

## Edge cases
- A second open report on the same food is ignored, not shown as an error.
- Searches under 3 letters are not counted.

## Out of scope
- Editing the built-in exercise list (it ships with the app). Admins see popular own exercises to add by hand.
- Diet tags on shared foods. They start with none.

## Tests
| Criterion | Test file |
|---|---|
| 1 to 5 | `src/db/foodAdmin.test.ts` |
| 6, 7 | `src/admin/foods.test.tsx` |
| 8 to 10 | `src/log/foodHelp.test.tsx` |
