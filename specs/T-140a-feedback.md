# T-140a: Feedback and "who comes back"

Status: built
Task: [T-140](../tasks/TASKS.md)

## Problem
Before the real-user test (20 to 50 people for a month), people need a simple
way to tell us what works. DK needs to see if people keep coming back.

## Acceptance criteria
1. Given a signed-in person, when they send feedback, then it is saved for
   them only, they can read only their own, and it is in "Download my data".
2. Given an owner with the second step, when they open Feedback, then they see
   all notes newest first, 50 at a time. Nobody else can read them.
3. Given people who joined in a week, when an owner opens Feedback, then they
   see how many joined, and how many came back in week 2 and week 4. A week
   that hasn't passed yet shows "Not yet", not zero.
4. On Me, "Send feedback" has three choices (Something is wrong, An idea,
   Something else), a message box and a Send button.
5. The Feedback page shows the counts table and the notes, with "Show more".

## Rules and reasons
- Coming back means logging food, a workout or a weigh-in on a day in that
  week. Week 2 is days 7 to 13 after joining; week 4 is days 21 to 27.
- Weeks start on Monday, India time. Only people (not coaches) are counted.
- The table shows the last 8 weeks. Counts only; no person is named.

## Data and privacy
- Migration `20261204000000_feedback.sql`: table `feedback` (kind, note up to
  1,000 letters). People add and read their own. Deleted with the account.
- `admin_feedback` and `admin_come_back`: owners with the second step only.
- `export_my_data` now has `feedback`. The privacy policy says we keep it.

## Edge cases
- Empty or too long note: Send stays off; the database refuses it too.
- No internet: the plain error asks to check the connection.

## Out of scope
Answering feedback in the app (people use "Ask for a change" for that).
Running the real-user test itself, which is T-140b.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2, 3 | `src/db/feedback.test.ts` |
| 4, 5 | `src/admin/feedback.test.tsx` |
