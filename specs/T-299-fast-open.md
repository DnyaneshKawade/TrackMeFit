# T-299: The app opens fast on a slow phone

Status: built
Task: [T-299](../tasks/TASKS.md)

## Problem
DK asked on 25 Dec for the whole app to be as fast as possible. On each open, the app waited for two network trips before any screen showed: one to check the sign-in and one to read the account. The page itself also came from the network first, even when the phone had a copy.

## Acceptance criteria
1. Given a returning person, when the app opens, then the account comes from the phone's saved sign-in with no network trip, and the sign-in event refreshes it.
2. Given a first open, when the first check and the sign-in event both ask, then the account is read once.
3. Given a saved account of another person, when someone opens the app, then it is never used.
4. Given a person signs out, or there is no sign-in, then the saved account is forgotten.
5. Given a person chooses a role, then the saved account keeps it, so the next open does not ask again.
6. Given a new version installs, then the page and its main files are saved on the phone.
7. Given a saved page, when the app opens, then it shows at once, and a fresh copy is saved for next time.
8. Given nothing saved and no connection, then the page answers with an error, not a hang.
9. Given a plain page such as the privacy page, then it still comes fresh from the network.
10. Given the database rules, then none reads the signed-in person once per row, and each person still sees only their own rows.

## Rules and reasons
- Research used: Supabase's advice to write `(select auth.uid())` in row rules, so Postgres works it out once per query; the app shell and stale-while-revalidate patterns for installable web apps; preconnect and font preload from Core Web Vitals guidance.
- The saved account only decides which screen shows first. The database checks the real sign-in on every request.
- After a new version, the first open shows the saved version. The next open shows the new one.

## Data and privacy
- Migration `20270111120000_rls_speed.sql` rewrites every public row rule the same way. The rules allow and refuse exactly the same rows.
- The phone keeps the account's id, email, name and role in `tmf:account`. Supabase already keeps the same in its saved sign-in. Health answers are never saved there.
- Signing out removes it.

## Edge cases
- No browser storage: the app reads the account each time, as before.
- Old files removed by a new version: the existing one-time reload (T-166) still applies.

## Out of scope
- Saving targets and plans on the phone for the first screen.

## Tests
| Criterion | Test file |
|---|---|
| 1-5 | `src/auth/fastStart.test.ts` 1-5 |
| 6-9 | `src/swSpeed.test.ts` 1-4, `build/swStamp.test.ts` |
| 10 | `src/db/rlsSpeed.test.ts` 1-2 |
