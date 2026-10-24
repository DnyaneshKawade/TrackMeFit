# T-083: Stuck at the calorie floor

Status: built
Task: [T-083](../tasks/TASKS.md)

## Problem
Some people reach the lowest safe calories (1,500 men, 1,200 women) and their weight stops moving.
The app must not go lower without a coach. Today it shows nothing, so they may give up or cut on their own.

## Acceptance criteria
1. At the goal level, when that is the floor and weight has fallen less than half the planned pace in 2 weeks, the Food tab shows "Your weight has not moved much in 2 weeks. You are at the lowest safe calories." with checks: log every bite, weigh food, walk more, then see a doctor. Calories never go lower.
2. No card when weight falls at half the pace or more, without recent weigh-ins, or when the goal level is above the floor.
3. After 8 weeks of eating less (suggested targets below the burn, no break), the card also offers "Take a 2-week break" at the calories you burn. Nothing changes until the person taps it.
4. The break lasts 2 weeks. Then the app asks "Your 2-week break is over. Go back to 1,200 calories a day?" with "Use it" and "Not now".
5. "OK" or "Not now" hides the card for a week.

## Rules and reasons
- A higher suggested target than the one before means a break, since steps only go down.
- A target set by hand, or a break, starts the 8-week count again.
- Evidence: diet breaks of 1-2 weeks (Byrne 2018 MATADOR; Peos 2021 ICECAP) help people stay with a diet; fat loss is about the same.
- The words avoid "maintenance": "the calories you burn".

## Data and privacy
No database change. It uses the target history already stored (T-062).

## Edge cases
- History fails to load: only the current target counts, so no break is offered too early.
- A coach's targets are never stepped, so no card.
- A learned burn (T-067d) is used for the break level when known.

## Out of scope
Changing the floor, and breaks at other times than when stuck.

## Tests
| Criterion | Test file |
|---|---|
| 1–4 | `src/engine/floorStuck.test.ts` |
| 3 | `src/profile/cutHistory.test.ts` |
| 1, 3, 5 | `src/targets/floorCard.test.tsx` |
