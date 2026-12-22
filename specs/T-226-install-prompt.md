# T-226: Add to home screen, after 3 days of use

Status: built
Task: T-226 (part of the T-210 plan)

## Why
Most people find the app in a browser and never install it.
An installed app opens in one tap and gets the app icon shortcuts (T-214).
Asking on day one is pushy, so we wait until people have used it for 3 days.

## What people see
- On Android Chrome, from the third day, today's Food tab shows:
  "Add Track Me Fit to your home screen. It opens in one tap, like any app."
- "Add to home screen" opens the phone's own install box.
- "Not now" hides the card for 30 days.
- Nothing shows once the app is installed, or in browsers that can't install.

## Rules
- The browser's install event is caught before the app draws, and kept until the card asks.
- The first day of use and "Not now" are kept on the phone only.
- `installCard` is a pure function that returns a reason for each choice.

## Acceptance criteria and tests (`src/install/install.test.tsx`)
1. Shows only from day 3, when the browser can install and the app isn't installed. Test 1.
2. "Not now" hides it for 30 days. Tests 2 and 4.
3. The button opens the phone's install box, and the card goes away. Test 3.
