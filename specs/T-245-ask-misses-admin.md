# T-245: Questions with no answer, for admins

Status: built
Task: [T-245](../tasks/TASKS.md)

## Problem
The Ask box saves questions it had no card for, with no name (T-242). Admins need to see them to choose which cards to write next. The same question comes in many ways, so the list must group them.

## Acceptance criteria
1. Given saved questions, when they are grouped, then questions with the same match words form one group. Groups with the most asks come first, then the newest.
2. Given an admin (content or owner) on the Admin tab, when they open "Questions", then they see each group with how many times it was asked and when last.
3. Given a group an admin has written a card for, when they tap "Clear", then all its saved questions are removed and the group leaves the list.

## Rules and reasons
- Grouping uses the Ask matcher's own words, so "vajan kaise badhaye" and "how to gain vajan" land together.
- Only the newest 500 questions load. That is enough to pick the next cards, and keeps the page fast.

## Data and privacy
No new data. The table already keeps only the words and the day. Reading and clearing are for admins only (database rules from T-242).

## Edge cases
- A question with only common words keeps its own lowercase text as its group.
- Clearing fails (no network)? The group stays and an error shows.

## Out of scope
- Writing a card from this page.

## Tests
| Criterion | Test file |
|---|---|
| 1 | `src/ask/missGroups.test.ts` (1) |
| 2, 3 | `src/admin/questions.test.tsx` (2, 3) |
| Database rules | `src/db/askMisses.test.ts` (12) |
