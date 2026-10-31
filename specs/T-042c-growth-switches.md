# T-042c2 and T-042c5: Growth counts, switches and a banner

Status: built
Task: [T-042c2, T-042c5](../tasks/TASKS.md)

## Problem
Owners can't see where new people stop, or which parts of the app get used. During a problem they can't pause sign-ups or food sharing, or tell everyone what is going on.

## Acceptance criteria
1. Given a seeded database, when an owner opens Feedback, then Growth shows the steps after joining (last 30 days) and feature use, as counts only.
2. Given Growth, when it shows, then each step reads "36 of 40 (90%)", and week 2 reads "10 of 25".
3. Given new sign-ups are off, when anyone tries to make an account, then the database refuses; the sign-in screen can read the switch before sign-in.
4. Given the Today page, when an owner turns a switch off or sets a banner, then each needs a reason and goes in the log.
5. Given sign-ups are paused, when someone opens Create account, then it says so and the button is off; the banner shows before and after sign-in.
6. Given food sharing is off, when a person shares a food, then it says sharing is paused; taking an ask back still works.

## Rules and reasons
- "New sign-ups are paused for now. Please try again later."
- "Sharing is paused for now. Please try again later."
- The banner is at most 160 letters. An empty banner hides it.
- Complaints: the Requests page already shows the days left on each open request, oldest first.

## Data and privacy
- Migrations `20261219000000_admin_growth.sql` (function `admin_growth`) and `20261220000000_switches.sql` (switches, banner, sign-up trigger).
- People who are not signed in can read only the sign-up switch and the banner.
- Growth shows counts only, never a person.

## Out of scope
- A maintenance mode that blocks the whole app.

## Tests
| Criterion | Test file |
|---|---|
| 1 | `src/db/adminGrowth.test.ts` |
| 2 | `src/admin/growth.test.tsx` |
| 3 | `src/db/switches.test.ts` |
| 4 to 6 | `src/admin/switches.test.tsx` |
