# T-265: Weekly "Did you know?" tip

Status: built
Task: [T-265](../tasks/TASKS.md); playbook section 9.

## Problem
The Ask cards teach a lot, but only when someone asks. A small new fact each week gives people a reason to open Today and learn one idea at a time.

## Acceptance criteria
1. Cards that send people to a doctor, or speak to one health group (conditions, women's health, ages, pain), are never a tip.
2. Each week has one tip, the same all week, showing the card's question and its first paragraph.
3. Tips come first from topics that fit the person's goal, and a card is never shown twice.
4. "Read more" opens the Ask box with the tip's question.
5. "Got it" hides the tip until next week; next week brings a new one.

## Rules and reasons
A new fact each week is a small surprise people look for (variable reward, Eyal 2014), and it teaches without a lecture. At most once a week, so it never nags.

## Data and privacy
Kept on the phone only: which tips were shown and closed. The cards load in their own file, only when Today shows.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2, 3 | `src/engine/weeklyTip.test.ts` |
| 2, 4, 5 | `src/ask/weeklyTip.test.tsx` |
