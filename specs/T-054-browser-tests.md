# T-054: Browser tests

Status: built
Task: [T-054](../tasks/TASKS.md)

## Problem
Screen tests run in a fake browser (jsdom). They miss real layout, real
clicks and script errors that only a browser shows. The three paths people
use most need a check in a real browser on every pull request.

## Acceptance criteria
1. Given a new person, when they create an account, sign out and sign back in,
   then a wrong password shows "Email or password is wrong." and the right one
   opens the app.
2. Given a signed-in person, when they add 1 roti to lunch, then lunch shows
   40 g and 102 calories.
3. Given a signed-in person, when they log 40 kg × 10 on bench press and tap
   Done, then the summary shows 400 kg lifted.
4. In every test, the page shows no script errors and never scrolls sideways
   at phone size.

## How it works
- `e2e/harness/` is a test page with the real `AppShell` and in-memory stores,
  plus a memory sign-in service. It is not part of the app build.
- `e2e/vite.config.ts` serves it; Playwright starts it and runs Chromium at
  phone size (Pixel 7).
- CI installs Chromium and runs `npm run e2e` after the build.

## Data and privacy
No database, no accounts, no keys. Test emails are made up.

## Out of scope
Tests against the preview link and its database. They need a separate
preview database and a test account (T-053).

## Tests
| Criterion | Test |
|---|---|
| 1 | `e2e/app.e2e.ts` (creates an account, signs out and signs back in) |
| 2 | `e2e/app.e2e.ts` (logs a roti for lunch and the day adds it up) |
| 3 | `e2e/app.e2e.ts` (logs a bench press set and saves the workout) |
| 4 | Every test in `e2e/app.e2e.ts` |
