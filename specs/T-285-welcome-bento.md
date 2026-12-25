# T-285: Welcome page in the Bento look

Status: built
Task: T-285 (DK, 25 Dec 2026: "welcome page needs to be updated as per new ui")

## What
The welcome page (/welcome.html) matches the app's Bento tiles, in day and night.

## Acceptance criteria
1. The page has no scripts and opens the app with "Start free". Test: build/welcomePage.test.ts 1.
2. Six feature tiles and three phone pictures with alt text. Test: build/welcomePage.test.ts 2.
3. It uses the app's fonts (Sora, Inter) from /fonts, three number tiles, a "Sign in" pill, and follows the phone's dark setting. Test: build/welcomePage.test.ts 3.
4. The phone pictures and the store picture show the new look. They are made by scripts/store/screenshots.mjs and feature-graphic.mjs. Checked by eye.

5. The Privacy, Terms, Delete account and What's new pages use the same look. Test: build/privacyPage.test.ts.
6. The daily targets form, plan editor, file picker and admin pages use tiles and soft fields. Checked by eye, day and night.

## Notes
- Fonts are copied at build time to dist/fonts with fixed names, so the plain page can load them.
