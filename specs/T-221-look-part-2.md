# T-221, T-223, T-225: Look part 2

Status: built
Tasks: T-221, T-223, T-225 (part of the T-210 plan)

## T-221: Progress puts results first
- Once today's weight is saved, the weight form folds to one line: "✓ Today: 62.5 kg", with "Change" and "Add an earlier day".
- So the average, challenges and badges move up the screen.
- Tests: `src/progress/Progress.test.tsx` (save, fold, change; earlier day), `src/App.test.tsx`.

## T-223: Drawings for empty screens
- Small line drawings in the app's own colours: friends, a goal flag, a plate and a dumbbell.
- Shown on the empty friends' feed, empty challenges, empty records, and food search with no match.
- They are decoration only, hidden from screen readers.
- Tests: `src/ui/emptyArt.test.tsx`.

## T-225: Share a win as a picture
- An earned badge and a won challenge get a "Share" button.
- It draws a square picture: the emoji, the win, a short line and "Track Me Fit · free diet and gym app".
- Nothing about food or weight is on it.
- The phone's share sheet opens, for WhatsApp or Instagram. Where a phone can't share pictures, the picture is saved instead.
- The "Share a workout" switch (T-187) hides it too.
- Tests: `src/share/winCard.test.tsx` 1 to 6. The picture was also checked in Chromium.
