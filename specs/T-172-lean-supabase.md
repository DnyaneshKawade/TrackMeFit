# T-172: Make room in the main download

Status: built
Task: [T-172](../tasks/TASKS.md)

## Problem
The main download was at 138 KB of its 140 KB limit, so new screens no longer fit. The Supabase client loads its file storage and live-update code at start, though most people never use them on the first screen.

## Acceptance criteria
1. Given file storage, when the app starts, then the storage code is not loaded; the first file call loads it and runs.
2. Given live updates, when the app starts, then that code is not loaded; the first chat subscribe loads it with the sign-in and every listener, and removing a channel works before and after.
3. Given a build, when `npm run size` runs, then the main download has at least 10 KB to spare.

## Rules and reasons
- A build plugin swaps the two Supabase parts for small stand-ins, only inside the Supabase client.
- The stand-ins pass every call to the real code once it loads, so the app code does not change.
- A storage bucket is not a promise, so `await` on it is safe.

## Data and privacy
No data changes.

## Edge cases
- Offline: the parts are cached by the service worker after the first load, like other screens.
- A chat closed before its live part loads never opens a connection.

## Out of scope
- Sign-in code (auth) stays in the main download: the first screen needs it.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/sb/lean.test.ts` |
| 3 | `npm run size` (main 115.3 KB of 140 KB) |
