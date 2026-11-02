# T-194: Speak to log

Status: built
Task: [T-194](../tasks/TASKS.md)

## Problem
Typing food on a phone is slow. Speaking "2 roti, 1 katori dal and rice" is faster.
MyFitnessPal and Healthify charge for voice logging. We use the phone's own voice typing, free.

## Acceptance criteria
1. Given a phone with voice typing, when the person taps Speak for the first time, then a note says the phone turns sound into words, that Google or Apple may hear it, and that we never get the sound. After "Start speaking", the heard words fill the search, and a spoken meal offers "Add as one meal". The note shows only once.
2. Given a spoken meal with no commas ("two roti one katori dal"), when it is read, then it splits at each number; "chicken 65" stays one food.
3. Given a blocked microphone, when the person speaks, then the screen says how to allow it. Given a phone with no voice typing, then no Speak button shows.

## Rules and reasons
- Indian English (`en-IN`) is used, as it reads Hinglish food names best.
- Nothing is logged from speech alone: the words go into the search, and the person checks the meal.

## Data and privacy
- No database change. The app never gets the sound, only the words.
- The phone's maker may process the sound. The privacy policy now says so.
- `Permissions-Policy` now allows the microphone for our own site only (`microphone=(self)`).

## Edge cases
- The phone ends or fails at once: the button goes back to Speak.
- Private mode: the note may show again, which is fine.

## Out of scope
Hindi speech (with T-143), on-device-only speech (still experimental in browsers).

## Tests
| Criterion | Test file |
|---|---|
| 1, 3 | `src/log/speak.test.tsx` |
| 2 | `src/food/mealLine.test.ts` |
| 3 (header) | `src/pwa.test.ts` |
