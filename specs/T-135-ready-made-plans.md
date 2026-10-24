# T-135: Ready-made workout plans

Status: built
Task: [T-135](../tasks/TASKS.md)

## Problem
People can get one suggested plan, but they can't browse plans and pick one.
Apps like RP and Hevy offer a list of plans. DK asked for 16 plans with basic English names (22 Oct 2026).
Research: `reviews/ready-made-plans.md` in the project files.

## Acceptance criteria
1. The Training tab has a "Ready-made plans" button. It lists 16 plans: Fit in 2 Days, Strong Start, Get Strong, Strong and Fit, Big and Strong, Muscle Plus, Full Power, Home Strong, Home Strong Plus, Fit Anywhere, Strong Legs, Big Arms, Big Chest, Strong Back, Fit for Life (60 and above), Small Gym Plan. Each has one plain line (days, where).
2. Every exercise is in the library, has 2 to 4 sets, and shows once a day. No muscle gets more than 10 sets in a day.
3. Home plans use only dumbbells, kettlebells and body weight. Fit Anywhere uses body weight only. The Small Gym Plan needs no machines, cables or Smith machine.
4. The best plan is shown first, marked "Best for you" with its reasons. It is picked from days a week, experience, where you train and age.
5. "Use this plan" opens the plan in the plan editor. Nothing is saved until "Save plan".
6. Focus plans (Strong Legs, Big Arms, Big Chest, Strong Back) mark their muscles "Grow more" (T-082h). Fit for Life uses 8 to 12 reps on big lifts and has a carry move (T-082l).

## Rules and reasons
- Only plans the person can do with their kit count. A gym can do every plan; home can do home and no-equipment plans.
- Only plans for the person's level count, unless none fits their kit.
- Closest days a week wins. A plan that matches where they train gets a small plus. Focus plans are never the default pick.
- From 60, Fit for Life comes first when the kit fits, and days count as 3 at most. Under 60 it is never the pick.
- Reasons the person sees: "It is made for people 60 and over.", "At 60 and over, 3 workouts a week help you recover.", "It has 4 workouts a week, like your answer.", "It suits people new to lifting.", "It fits where you train.", "The app still sets your sets and weights each week."
- Names are our own. No famous program names, which can be trademarks.

## Data and privacy
No database change. Plans are data in the app. A picked plan saves like any plan.

## Edge cases
- No onboarding answers: 3 days, beginner, gym.
- An answer of 0, 1 or 7 days picks the closest plan.
- 60 and over with no equipment: Fit Anywhere.

## Out of scope
Filters on the list, coach plans shared with everyone, and "Build my own block" (T-136).

## Tests
| Criterion | Test file |
|---|---|
| 1–3, 6 | `src/training/readyPlans.test.ts` |
| 4 | `src/training/readyPlans.test.ts`, `src/training/readyPlans.test.tsx` |
| 1, 5 | `src/training/readyPlans.test.tsx` |
