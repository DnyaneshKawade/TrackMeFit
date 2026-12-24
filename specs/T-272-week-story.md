# T-272: Your week as a story

Status: built
Task: [T-272](../tasks/TASKS.md)

## Problem
The "Your week" card (T-149) lists wins in a small box, so they are easy to skip.
Wins land better one at a time, like a phone story.

## Acceptance criteria
1. Each win is its own slide, then the weight before and now, then the next step last. Swipe or tap Next; Done on the last slide hides it, as OK did.

## Rules and reasons
- Same wins and next step as T-149. Dots show where you are.

## Data and privacy
- Nothing new is read or saved.

## Edge cases
- One win and no weight: 2 slides.
- Screen readers: hidden slides are marked hidden; each slide says "2 of 4".

## Out of scope
- Sharing the story as a picture.

## Tests
| Criterion | Test file |
|---|---|
| 1 | src/log/weekCard.test.tsx |
