# T-166: Error screen instead of a blank page

Status: built
Task: [T-166](../tasks/TASKS.md)

## Problem
DK saw a blank white page after PR #186 was deployed (25 Oct 2026). With no error screen, any crash leaves the page empty, and nobody can see why.

## Acceptance criteria
1. Given the app crashes while drawing, then it shows "Something went wrong.", the error text and a Reload button.
2. Given a new version removed a file the open page asks for, then the page reloads by itself once, never in a loop.

## Rules and reasons
- The error text is shown small, so a screenshot tells us the cause.
- The automatic reload happens once per tab, so a real bug can't cause endless reloads.

## Data and privacy
- No database change. One flag in the tab's session storage.

## Out of scope
- Sending errors to a service (T-042c3).

## Tests
| Criterion | Test file |
|---|---|
| 1-2 | `src/errorScreen.test.tsx` |
