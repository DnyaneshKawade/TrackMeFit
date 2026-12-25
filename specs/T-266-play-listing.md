# T-266: Play Store listing in English and Hindi

Status: built
Task: T-266 in tasks/TASKS.md

## Why
DK chose the website plus the Play Store on 25 Dec 2026. The listing must be ready when the Play account is.
Many people in India read Hindi more easily than English.

## What
- The listing text lives in `build/storeListing.ts`: name, short and full description, in English (India) and Hindi.
- It now covers Ask and the coach tools.
- Six phone pictures in the Bento look: Today, Add food, Workouts, a workout in progress, Progress, Ask.
- The banner no longer says "Free", because Play does not allow price words in pictures.
- docs/play-store.md adds coach UPI records to the data safety form and explains why Play billing is not needed.

## Why people come back
The listing shows the daily loop: log food fast, follow a plan, see progress. Hindi text widens who finds the app.

## Acceptance criteria (tests in build/storeListing.test.ts)
1. Every listing fits Play's limits: name 30, short 80, full 4,000 characters.
2. No name uses price or ranking words, and no text uses emoji or words in all capitals.
3. The Hindi listing has the same sections and points as the English one.
4. The numbers in the listing match the app (over 400 exercises, over 2,000 dishes).
5. English sentences have 20 words or fewer.
6. All six phone pictures exist.

## Not in this task
Making the Play account, the Android package and submitting: DK's steps in docs/play-store.md.
