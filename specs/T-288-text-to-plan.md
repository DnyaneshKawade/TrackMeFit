# T-288: Paste a plan as text

Status: built
Task: T-288 (study gap C5, trackmefit-notes/coach-platform-study-dec-2026.md)

## What
In the plan editor, "Paste a plan as text" opens a box. The coach or person pastes a plan from WhatsApp, Notes or Excel, then taps "Read it". The app says what it found, like "Found 2 days and 5 exercises. Add 1 by hand.", and lists names it could not find. "Add these days" adds them to the plan, which can still be changed before saving.

## What it reads
- Exercises: "Bench press 4x8", "Squat 3 x 8-12", "Rows 3*10", "Curls 3 sets of 12 reps", with or without "1." or "-" in front.
- Days: any other line, like "Day 1 - Push" or "Legs:". "Push day: bench 4x8, rows 3x10" puts a day and its exercises on one line.
- Exercises before any day go in "Day 1". "Bench press" means the barbell one, then dumbbell, then machine.
- Sets stay 1 to 10 and reps 1 to 100. At most 14 days.

Our own reader, no outside AI (free forever).

## Why people come back
Coaches already have plans written down. Moving them in takes one paste instead of many taps, so the coach starts using the app on day one.

## Acceptance criteria
1. Reads days and exercises in common ways of writing them. Test: src/training/textPlan.test.ts 1.
2. Reads a day and its exercises on one line. Test: textPlan.test.ts 2.
3. Lists names it can not find, and keeps numbers in range. Test: textPlan.test.ts 3.
4. The coach pastes text, checks what was found, and the days are added. Test: src/training/pastePlan.test.tsx 4.
