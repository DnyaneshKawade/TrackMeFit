# T-294: Drop-off radar for coaches

Status: built
Task: T-294 in tasks/TASKS.md. Plan: coach part 2, E2.

## Why
Clients log less for weeks before they quit. Coaches notice too late.
Studies: little weight change in the first 2 weeks was the strongest dropout sign in the DIRECT trial (Greenberg 2009).
Fewer logins come before early dropout (Alexander 2018). Self-monitoring cuts dropout (Burke 2011).

## What
- `client_activity(p_today)`: one call returns, per active client, days with food and workouts in each of the last 4 weeks, the last check-in and when coaching started.
- `src/engine/dropRisk.ts` compares each client with their OWN usual weeks:
  - quiet: no food logged for 4+ days;
  - logging down: this week is half or less of their usual (after 2 weeks of coaching);
  - training down: the same for workouts;
  - check-in missed: none for 2 weeks;
  - slow start: fat-loss goal, days 10 to 28, weight down less than 0.5%.
- Two signs (or one strong one) make "Drifting"; three or more points make "At risk".
- Clients shows "Might stop soon" with the reasons, a kind message to send in one tap, Open, and "Why?" research.

## Why people come back
A kind message at the right time brings people back before they quit (supportive accountability, Mohr 2011).

## Acceptance criteria
DB tests in src/db/clientActivity.test.ts (1-2), engine tests in src/engine/dropRisk.test.ts (1-5), screen tests in src/coach/dropRadar.test.tsx (6-7).
- DB 1. Counts days with food and workouts in each of the last 4 weeks, this week first.
- DB 2. People who are not the coach see nothing.
1. A client logging as usual is fine.
2. Logging falls to half their own usual: drifting, with a kind message. The same days are fine for someone who always logs that much.
3. No food for days, fewer workouts and a missed check-in: at risk.
4. A new client with little early weight change is flagged, with the early-results research.
5. A single small sign alone is not enough.
6. The screen lists the drifting client and sends the message in one tap.
7. Nothing shows when everyone is on their usual track.
