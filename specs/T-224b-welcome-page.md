# T-224b: Welcome page and store picture

Status: built
Task: [T-224b](../tasks/TASKS.md)

## Problem
The store listing needs a website and a 1024 × 500 feature graphic.
People who get a link should see what the app does before signing up.

## Acceptance criteria
1. /welcome.html is a plain page with no scripts. Its "Start free" button opens the app.
2. It shows six features and three phone pictures, each with alt text, and a share picture.
3. public/store/feature-graphic.png is exactly 1024 × 500, made by a script anyone can run again.
4. A signed-out person on their first visit goes to the welcome page once; later visits go straight to sign-in.
5. "Start free" comes back to "/#start" and opens "Create account". Sign-in also has a "See what it does" link.

## Rules and reasons
- Calm Clinic colours: Ocean blue and Pearl grey. Dark mode follows the phone.
- Words follow docs/words.md and live in src/welcome/words.ts so the words test checks them.

## Data and privacy
- No data, no scripts, no tracking.

## Out of scope
- Uploading to any store (not going live yet, DK 22 Dec 2026).

## Tests
| Criterion | Test file |
|---|---|
| 1-2 | build/welcomePage.test.ts |
| 3 | Checked by hand: 1024 × 500 PNG |
| 4 | src/welcome/firstVisit.test.ts |
| 5 | src/auth/SignIn.test.tsx |
