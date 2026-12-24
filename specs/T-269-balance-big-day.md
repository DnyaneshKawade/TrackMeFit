# T-269: Balance a big day

Status: built
Task: [T-269](../tasks/TASKS.md)

## Problem
After a wedding or a party, people feel they "ruined" the week and often give up.
A good coach says it is fine and spreads the extra over the next two days.
DK asked for coaching better than the best human coach (24 Dec 2026).

## Acceptance criteria
1. Given yesterday was at least 20% and 300 calories over, the next 2 days are offered a little less each, at most 15% of the target.
2. Given a small overshoot, there is no offer, and the lowered target never goes under the floor (1500 men, 1200 women).
3. Given the person said yes, today and tomorrow show the lower target, and the day after is back to normal.
4. The card uses kind words and changes nothing until the person taps "Yes, balance it".
5. The answer (yes, or "No, carry on" for today) is kept per person on this phone.

## Rules and reasons
- Title: "Yesterday was 700 calories over". Reason: "That's fine. Eat 250 less today and tomorrow to balance it."
- A "Why?" card: weight follows the week, not one day; flexible plans are easier to keep (Westenhoefer 1999; Smith 1999).
- Steps of 50 calories. Less than 100 a day is not offered.
- Not shown when a coach set the targets: the coach decides.
- Only on today, never on past days.

## Data and privacy
- No database change. The answer is in localStorage (`tmf-balance:<user>`, `tmf-balance-no:<user>`).
- Saved targets are never changed; only today's shown target is lowered.

## Edge cases
- No food logged yesterday: no offer.
- Training-day split: the balance is taken off that day's split target.
- Private mode: the answer lasts for this visit.

## Out of scope
- Spreading over more than 2 days, or balancing a low day upward.

## Tests
| Criterion | Test file |
|---|---|
| 1-3 | src/engine/balance.test.ts |
| 4-5 | src/log/balanceCard.test.tsx |
