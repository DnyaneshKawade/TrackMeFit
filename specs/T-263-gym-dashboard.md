# T-263: Gym owner dashboard

Status: built
Task: [T-263](../tasks/TASKS.md)

## Problem
The business plan sells the app through gyms. A gym owner wants to know which members use it and who is about to stop coming. Members who stop early often quit the gym too, and a call at that point is the cheapest way to keep them. The owner must never see members' health data.

## Acceptance criteria
1. Given a member's last use, days of use this week and join date, when the dashboard runs, then they are active, using it less, may leave soon, or not started yet, each with a reason.
2. Given several members, when the owner opens the dashboard, then it counts active members and lists the most urgent first.
3. Given a coach with no gym, when they name one, then they get a gym code to share.
4. Given an owner with members, when they open the Clients tab, then they see who needs a call, and can remove a member after a second tap.
5. Given a member with a code, when they join, then they are told the gym sees only their first name and days of use, and they can leave.
DB: only coaches make gyms; renaming keeps the code; members join, move or leave; nobody reads the tables directly; the dashboard has only name, join date, last use and days of use; the switch turns joining off.

## Rules and reasons
- Active: used the app on 3 or more of the last 7 days ("Used the app on 4 of the last 7 days.").
- May leave soon: no use for 7 days or more, or never used it 7 days after joining.
- Not started yet: joined less than 7 days ago with no use.
- "Use" means a food log, a done workout or a weigh-in on that day.

## Data and privacy
- Migration `20270103000000_gyms.sql`: tables `gyms` (one per owner, 8-letter code) and `gym_members` (one gym per person). RLS on, no direct grants. All access through security-definer functions.
- `gym_dashboard()` returns first name, join date, last active day and active days for the owner's own members only. Never food, weight or workouts.
- Both tables are in `person_data`, so a person's data request and account delete cover them.
- Admin switch `feature:gyms`.

## Edge cases
- Code typed with a dash or in small letters still works.
- An owner can't join their own gym. Joining another gym moves the member.
- Offline: an error line, nothing else breaks.

## Out of scope
Billing, promo payouts, trainer logins under a gym, and gym branding. Those wait on the business plan.

## Tests
| Criterion | Test file |
|---|---|
| 1–2 | src/engine/gymDashboard.test.ts |
| 3–5 | src/gym/gym.test.tsx |
| DB | src/db/gyms.test.ts |
