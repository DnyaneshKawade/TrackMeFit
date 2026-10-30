# T-045b: Tables out and weights in

Status: built
Task: [T-045b](../tasks/TASKS.md)

## Problem
People want their data in a spreadsheet, not only as one JSON file. People moving from another app want their old weights in Track Me Fit.

## Acceptance criteria
1. Given a food log, sets and body data, when they become tables, then rows are oldest first, with commas and quotes kept safe.
2. Given the Account page, when the person picks Food log, Workouts or Weight and body size, then each is saved as its own CSV file.
3. Given dates like 30/10/2026, 30-10-26 or 2026-10-30, when read, then day comes first as in India; impossible dates are not read.
4. Given a table from another app, when read, then the date and weight columns are found, pounds become kg, and bad rows are left out.
5. Given the Progress page, when a file is brought in, then only days without a weigh-in are added, in one write.

## Rules and reasons
- A day that already has a weigh-in keeps it: "Days you already have stay as they are."
- Weights outside 20 to 350 kg are left out, and the count is shown.
- If a day appears twice in the file, the last row wins.

## Data and privacy
- No new tables. Weights go to `weigh_ins` with one upsert.
- The file is read on the phone. It is never sent anywhere else.

## Edge cases
- Files over 5 MB are refused. Separators can be comma, semicolon or tab.
- A file with no date or weight column gets a clear message.

## Out of scope
- Bringing in body sizes or food logs from other apps.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/account/tables.test.tsx` |
| 3, 4, 5 | `src/progress/importWeights.test.tsx` |
