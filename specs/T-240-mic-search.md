# T-240: Mic in the search box

Status: built
Task: [T-240](../tasks/TASKS.md)

## Problem
DK found that the Speak button (T-194) did not work on his phone. He asked for a mic icon inside the search box, like WhatsApp. It should work for food search and exercise search.

## Acceptance criteria
1. Given food search or exercise search, then a mic icon sits inside the search box. Tapping it starts voice typing. The words fill the search as the person speaks. Tapping again stops.
2. Each failure gives its own message: microphone blocked, nothing heard, or voice search not working here.
3. Given a phone or app with no voice typing, when the mic is tapped, then the search box gets focus. A message says to tap the mic on the keyboard.
4. The first tap still says who hears the sound (from T-194).

## Rules and reasons
- Likely cause of the failure: an iPhone app added to the home screen blocks voice typing. It reports "service-not-allowed". Before, this showed "Allow the microphone", which was wrong. Now it points to the keyboard mic, which works everywhere.
- Words now show while speaking, so the person sees it working.

## Data and privacy
- No database change. The sound goes to the phone maker's voice service, never to us.
- Privacy policy line now says foods and exercises.

## Edge cases
- Browsers with no voice typing (some Android browsers): the mic still shows and points to the keyboard mic.

## Out of scope
- Voice commands, like "add 3 sets".

## Tests
| Criterion | Test file |
|---|---|
| 1-3 | `src/ui/searchField.test.tsx` |
| 1, 3, 4 | `src/log/speak.test.tsx` |
| 1 | `e2e/app.e2e.ts` (logs a bench press set) |
