# T-167: Credits under Me

Status: built
Task: [T-167](../tasks/TASKS.md)

## Problem
The app uses free food data, a free font and free code. Some licences, like the Open Database License, ask us to name the source. There was no place in the app that did this.

## Acceptance criteria
1. Given the Me page, then a "Credits" section names Open Food Facts, USDA FoodData Central, the DM Sans font, React, Supabase and Vite.
2. Given the Credits section, then each credit links to its source, and the licences link to their full text.

## Rules and reasons
- Open Food Facts data is shared under the Open Database License, so we name it and link the licence.
- Links open with `rel="noreferrer"`, so other sites don't see where the visit came from.

## Data and privacy
- No database change. Nothing is stored.

## Out of scope
- Terms of use page (T-168).

## Tests
| Criterion | Test file |
|---|---|
| 1-2 | `src/account/credits.test.tsx` |
