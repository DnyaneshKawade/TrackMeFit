# T-102: Optional two-step sign-in

Status: built
Task: [T-102](../tasks/TASKS.md)

## Problem
A stolen or reused password opens someone's health data. Admins already must use a code app (T-042a).
Anyone else who wants that extra lock should be able to turn it on.

## Acceptance criteria
1. The Account page shows "Two-step sign-in: Off" or "On".
2. "Turn on two-step sign-in" shows a picture to scan and a key to type. It turns on only after a right code.
3. "Turn off" needs a code from the app too.
4. With it on, signing in shows "Enter your code" before the app. A wrong code says "This code is wrong. Type the newest code from your app." The app opens after a right code.
5. With it on, a sign-in without the code can't read, add or change any of the person's data, in any table with row-level security, or their photos.
6. People who never turned it on, or never finished, are not affected.

## Rules and reasons
- Codes come from any code app, like Google Authenticator (TOTP, Supabase MFA).
- "You type a code from a phone app when you sign in. Then a stolen password alone can't open your account."
- Lost phone: "Write to trackmefit5@gmail.com for help." An owner removes the code app in the Supabase dashboard after checking it is the person.

## Data and privacy
- Migration `20261201000000_two_step_sign_in.sql`: `public.second_step_ok()` and a restrictive "two-step sign-in" policy on every public table with row-level security, and on `storage.objects`.
- Supabase keeps the code app in `auth.mfa_factors`; we store nothing new.
- New tables must add the same policy (docs/engineering.md, section 7). A test fails if one is missing.

## Edge cases
- A set-up left half done is removed before a new one.
- Turning it off refreshes the sign-in, so the app keeps working.
- Admins keep their own rule; this adds nothing for them beyond the code they already use.

## Out of scope
Text-message codes, backup codes, and remembering a device.

## Tests
| Criterion | Test file |
|---|---|
| 5, 6 | `src/db/twoStep.test.ts` |
| 1–4 | `src/auth/secondStep.test.tsx` |
