# T-170: Tap a point on a workout graph

Status: built
Task: [T-170](../tasks/TASKS.md)

## Problem
The workout graphs show a line, but not the number at each point. People also want to jump from a point to that day's workout.

## Acceptance criteria
1. Given the training volume graph, when a dot or a day in the list is tapped, then the value and date show by the dot, and "Go to this workout" opens that day's workout. Tapping again hides it.
2. Given the weekly sets graph, when a week is tapped, then "Go to the last workout that week" opens it.
3. Given an exercise's graph, when a dot is tapped, then its value shows by the dot, with its sets and "Go to this workout".

## Rules and reasons
- Dots have a bigger tap area than they look, so a finger can hit them.
- The label stays inside the chart at the edges.
- With two workouts on one day, the first with sets opens. Skipped days never open.

## Data and privacy
- No new data. The day is read only when "Go to" is tapped (`sessionsOn`).

## Edge cases
- Offline: "Couldn’t open it. Check your connection."
- The graph inside a workout (exercise details from a set) has no "Go to" button, since that workout is already open.

## Out of scope
- The body weight and calorie graphs on the Progress page.

## Tests
| Criterion | Test file |
|---|---|
| 1–3 | `src/training/graphPoints.test.tsx` |
