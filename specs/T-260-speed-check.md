# T-260: Speed check in CI

Status: built
Task: [T-260](../tasks/TASKS.md)

## Problem
DK (24 Dec 2026) wants the app's speed and smoothness on par with the best apps. Most of our users have low-end Android phones on slow networks. Without a check, the app slows down a little with each feature and nobody notices.

## Acceptance criteria
1. Given a production build on a slow phone (CPU 4 times slower, Slow 4G), when the first screen loads, then its main content paints in under 2.5 s and the layout shift stays under 0.1.
2. Given a signed-in person on the same slow phone, when they switch tabs or ask a question in the Ask box, then the screen or answer shows in under 400 ms, and no tap takes over 200 ms to reach the next frame.

## Rules and reasons
- The budgets come from Google's Web Vitals "good" lines (LCP, CLS, INP) and the 400 ms Doherty threshold. They are in the product playbook, section 4.
- When a change misses a budget, we make it faster rather than raise the budget.

## Data and privacy
No data. The check uses the in-memory browser-test harness.

## Edge cases
- Tab code is loaded once before timing, as on a phone in daily use. A first-ever tab open on Slow 4G is slower, and the size budget covers that.
- Tests run one at a time, so they don't slow each other down.

## Out of scope
- Repeat-visit timing with the service worker.
- Real-phone timing (field data).

## Tests
| Criterion | Test file |
|---|---|
| 1 | `e2e/app.speed.ts` (1) |
| 2 | `e2e/app.speed.ts` (2) |
