# T-274: UI pass 1

Status: built
Task: [T-274](../tasks/TASKS.md)

## Problem
DK (24 Dec): "there is lot lot work to do on ui". A phone-size pass over every screen found:
the big greeting and journey bar took about 150 px on every tab; journey labels wrapped;
the Add food shortcuts wrapped to two lines; the Ask button showed during first-run setup.

## Acceptance criteria
1. The big greeting and the journey bar show on Today only; other tabs get a slim one-line bar.
2. The journey bar names only the current step; the others stay for screen readers.
3. Add food shortcuts sit on one line that scrolls sideways.
4. First-run setup shows no Ask button; it comes back after setup.

## Data and privacy
- No data change.

## Tests
| Criterion | Test file |
|---|---|
| 1-3 | Screenshots (before and after) |
| 4 | src/App.test.tsx |
