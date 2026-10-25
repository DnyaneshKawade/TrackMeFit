# T-160: "Copy from" the last day on each meal

Status: built (changed by DK, 25 Oct 2026)
Task: [T-160](../tasks/TASKS.md)

## Problem
Many people eat the same breakfast most days. Adding each food again takes many taps. The retention study (`reviews/keep-people-coming-back.md`) asked for one tap to repeat a meal.

## Acceptance criteria
1. Given yesterday's breakfast and an empty breakfast today, when "Copy from yesterday" is tapped, then all of yesterday's breakfast foods are added to today.
2. Given a meal that is empty on the last day, or already has food today, then no "Copy from" button shows for it.
3. Given no food yesterday, then the button copies from the last day with food, up to 30 days back, and names that day.
4. Given a meal plan, then the button does not show, since the plan's tick boxes do the same.

## Rules and reasons
- The button shows how many foods and calories it adds. It does not list every food name (DK: the long list was too much).
- Copies keep the same food and amount. They are not plan ticks, so the plan stays as it is.
- Foods are added one by one, so a lost connection keeps what was saved. It works offline with the same outbox.

## Data and privacy
- No database change. The last 30 days are read with one range query.

## Edge cases
- If the earlier days can't load, no button shows.
- A failed copy says so, and keeps what was already added.

## Out of scope
- Copying a whole day at once (T-048 tried this; DK rolled it back on 25 Oct 2026).
