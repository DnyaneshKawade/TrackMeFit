# T-251, T-252: A faster feel: press states, tap buzz, placeholder shapes

Status: built
Task: [T-251, T-252](../tasks/TASKS.md); playbook section 4 (tap feedback under 100 ms).

## Problem
Buttons gave no sign of a press until work was done, and screens said "Loading…" in grey text. Both make the app feel slower than it is (Nielsen 1993: under 100 ms feels instant).

## Acceptance criteria
1. Given any button, when it is pressed, then it shrinks a little and darkens at once (CSS only, no wait); plain links fade instead.
2. Given a main button or a tab, when pressed, then the phone gives one tiny buzz (8 ms); disabled buttons and plain links do not.
3. Given motion is off in Settings, or the phone asks for less motion, then there is no buzz and no shrink.
4. Given a screen or part still loading, then grey placeholder shapes show its layout, and screen readers still hear "Loading…".

## Rules and reasons
`touch-action: manipulation` removes the old 300 ms tap wait on phones. One page-wide listener, so no per-button code. Admin screens keep plain text.

## Data and privacy
None.

## Tests
| Criterion | Test file |
|---|---|
| 2, 3 | `src/ui/feel.test.tsx` (2, 3) |
| 4 | `src/ui/feel.test.tsx` (1); existing screen tests still find "Loading…" |
| 1 | CSS, checked by eye |
