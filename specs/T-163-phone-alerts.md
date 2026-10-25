# T-163: Phone alerts, opt-in

Status: agreed (part a built; part b is the server job)
Task: [T-163](../tasks/TASKS.md)

## Problem
People forget to log, and miss their weekly check and coach messages. Too
many alerts make people turn them off, or delete the app. DK chose "A few,
opt-in" on 25 Oct 2026. This replaces T-100.

## Acceptance criteria
1. Given every switch is off, no alert is sent.
2. Given food alerts are on, the reminder comes at the person's log time,
   only when nothing is logged (yesterday, for morning loggers).
3. Given weekly alerts are on, it comes at 10 am on check day. Given coach
   alerts are on, it comes in any waking hour when a message waits.
4. At most two alerts a day, each kind once, and none from 10 pm to 8 am.
5. The app asks once, after 3 days of use, only where the phone can show
   alerts and only when every switch is off.
6. Switches start off. People see and change only their own switches and
   phones.
7. Only the server job writes alerts sent. People read their own, and
   Download my data has them and when each phone was added, but not the
   push addresses.
8. A push shows the alert, and a tap opens the app.
9. In Me, turning a switch on asks the phone first, then saves.
10. When the phone says no, the switch stays off and says why.
11. On Today, "Not now" stops the question on this phone.
12. On Today, "Yes, turn on" turns on all three, or says why it could not.

## Rules and reasons
- Food reminder hour: after meals 8 pm, night 9 pm, morning 9 am, no answer
  8 pm.
- Order when two are due: coach, weekly, food.
- Every alert carries a plain reason, for the admin log and tests.
- The ask card sits in the bell (T-162), after the week card.

## Data and privacy
- Migration `20261202000000_phone_alerts.sql`: `push_subscriptions`,
  `alert_settings`, `alerts_sent`. Own rows only; `alerts_sent` is written
  by the service role.
- The public key goes in `VITE_VAPID_PUBLIC_KEY`. The private key stays a
  Supabase secret, used only by the server job (part b).
- Privacy policy: alerts and the phone's address are listed; alerts pass
  through Google or Apple.

## Edge cases
- iPhone: alerts work only when the app is on the home screen.
- No public key set: the ask card never shows, and switches say alerts are
  not set up yet.
- Two people on one phone: the phone's address belongs to whoever set it up
  first.

## Out of scope
Part b: the hourly server job that sends alerts (Edge Function and cron).

## Tests
| Criterion | Test file |
|---|---|
| 1 to 5 | `src/engine/alerts.test.ts` |
| 6, 7 | `src/db/phoneAlerts.test.ts` |
| 8 | `src/pwa.test.ts` |
| 9 to 12 | `src/account/phoneAlerts.test.tsx` |
