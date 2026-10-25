# T-056: Version and "What's new"

Status: built
Task: [T-056](../tasks/TASKS.md)

## Problem
The app had no version number, so a screenshot or bug report didn't say which build it came from. People also couldn't see what changed.

## Acceptance criteria
1. Given the work log, then the version is the newest day plus the number of entries that day, like 2026.10.25.28.
2. Given the Me page, then it shows "Version …" and a "What's new" link.
3. Given /changes.html, then it lists changes by day, newest first, as a plain page with no scripts.
4. Given planning notes, studies or "No code change" entries, then they stay off the page, and titles lose task numbers.

## Rules and reasons
- Made from `tasks/LOG.md` at build time, so there is no second list to keep up.
- The version needs no git history, because Vercel builds from a shallow copy.
- Only titles are shown. The log's lines name files and tests, which people don't need.

## Data and privacy
- No database change.

## Out of scope
- A "new in this version" pop-up in the app.

## Tests
| Criterion | Test file |
|---|---|
| 1, 3, 4 | `build/changelog.test.ts` |
| 2 | `src/account/Account.test.tsx` |
| 3 | `src/pwa.test.ts` (hosting leaves /changes.html alone) |
