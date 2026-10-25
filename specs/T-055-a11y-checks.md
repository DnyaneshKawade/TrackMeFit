# T-055: Automatic screen reader and keyboard checks

Status: built
Task: [T-055](../tasks/TASKS.md)

## Problem
Some people use the app with a screen reader or a keyboard. Nothing checked that buttons have names, boxes have labels, or tabs are set up right. A mistake would only show when someone got stuck.

## Acceptance criteria
1. Given any screen code, when lint runs in CI, then the jsx-a11y rules flag missing labels, wrong roles and click-only elements.
2. Given the sign-in, food log, add food, workouts, plan editor and Me screens, then axe finds no problems on them.
3. Given a button with no name or a box with no label, then the check finds it, so a passing test means something.

## Rules and reasons
- Colour contrast is left out of the tests, because it needs a real browser. Our colours were picked for contrast in the design work.
- `no-autofocus` is off. We move focus only when a sheet or search opens, which helps screen readers.
- The dark shade behind the messages panel closes it on a tap. Keyboard users press Escape, so that line skips two rules.

## Fixes found by the new rules
- Tab rows used `<nav role="tablist">`, which gives one element two meanings. They are now `<div role="tablist">`.
- The admin QR code's text said "Picture". Screen readers already say it's an image.

## Data and privacy
- No database change.

## Out of scope
- Full checks in a real browser (T-054).

## Tests
| Criterion | Test file |
|---|---|
| 1 | `eslint.config.js` (runs in `npm run check` and CI) |
| 2-3 | `src/a11y.test.tsx` |
