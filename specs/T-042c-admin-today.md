# T-042c1 and T-042c4: Owners' Today page and safety alerts

Status: built
Task: [T-042c1, T-042c4](../tasks/TASKS.md)

## Problem
Owners have no quick view of how the app is doing today. People in danger (a very low coach target, very fast loss, a child signing up) can go unseen.

## Acceptance criteria
1. Given the database, when an owner opens Today, then they see sign-ups, active people, waiting work and space used against the free plan.
2. Given a coach target under 1,200 calories, 3 weeks of loss over 1% a week, or a sign-up under 18 in the last 30 days, when an owner opens Today, then each shows as a safety alert.
3. Given Today, when it loads, then numbers show, with space as "X of 500 MB" and "X of 1024 MB".
4. Given a safety alert, when an owner acts, then they can email the person, or pause the coach with a reason.

## Rules and reasons
- "Meera set Asha’s target to 1100 calories. Our lowest is 1,200 calories." A target a person sets for themselves is not flagged here; the app's own floor handles it.
- "Asha lost about 1.5% a week for 3 weeks. Safe is up to 1% a week." Each of the 3 weeks must drop more than 1%, using weekly average weights.
- "Teen is 16 and joined on 29 Oct 2026. No parent has said yes yet."
- "Active" means food, a workout or a weight logged for that day.

## Data and privacy
- Migration `20261217000000_admin_today.sql`: functions `admin_today()` and `admin_safety_alerts()`. No new tables.
- Owners only, with the second step. Pausing a coach goes in the admin log, as on the Coaches page.

## Out of scope
- The daily summary email (needs an email service and its key, like T-042a3b).
- Errors from the app (T-042c3 adds Sentry).

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/db/adminToday.test.ts` |
| 3, 4 | `src/admin/today.test.tsx` |
