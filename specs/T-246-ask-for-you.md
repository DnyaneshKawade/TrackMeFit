# T-246: Ask answers that fit the person, and a better Ask button

Status: built
Task: [T-246](../tasks/TASKS.md)

## Problem
DK (24 Dec 2026) wants Ask answers to use what the app knows about the person, and to greet them by name. DK also said the Ask button looks too basic.

## Acceptance criteria
1. Given a person's weight, targets, goal, diet and health answers, when a card fits, then up to three "For you" lines show. Protein uses their target, or 1.4 to 1.6 g per kg. Water uses their weight. Diet adds veg, Jain or vegan picks.
2. Given health answers, then kidney trouble replaces protein numbers with "ask your doctor". An eating disorder hides calorie lines. Diabetes and pregnancy add a doctor line.
3. Given a first name, when an answer shows, then it opens with "Asha, here is what helps." With no name, no greeting shows.
4. Given the top bar, then the Ask button is a blue pill with a chat icon, styled before the Ask box loads.

## Rules and reasons
- Everything is worked out on the phone from data the app already has. Nothing new is saved or sent.
- Protein starts at 1.4 g/kg (DK, Oct 2026).

## Data and privacy
No new data. Weight, targets and profile are read when the Ask box opens.

## Edge cases
- No weight or target yet: no number lines, only diet or goal lines.
- Signed out or no profile: no "For you" box and no greeting.

## Out of scope
- Changing which card is chosen based on the person.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2, 3 | `src/engine/askForYou.test.ts` (1, 2, 3) |
| 3 | `src/ask/askBox.test.tsx` (17) |
| 4 | `src/ask/askBox.test.tsx` (18) |
