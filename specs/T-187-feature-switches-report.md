# T-187, T-188, T-189: Feature switches, My report, and no raw download

Status: built
Task: [T-187, T-188, T-189](../tasks/TASKS.md)
Study: `/mnt/project-files/trackmefit-notes/feature-switches-and-report.md`

## Problem
Owners could switch off only new sign-ups and food sharing. "Download my data" gave a raw JSON file
and three CSV tables. DK wants switches for any feature, and stats in place of the raw download.

## Acceptance criteria
1. Given the feature list, when the app opens, then every feature starts on.
2. Given an owner turns a feature off with a reason, when people use the app, then it is hidden. The change is logged.
3. Given a feature is off, when someone calls the server for it, then the database refuses.
4. Given a person opens Me, when they pick 30 days, 90 days or all time, then they see food, workout and progress stats.
5. Given the report is shown, when they tap "Save as PDF", then only the report prints.
6. Given the report is switched off, when they open Me, then it is hidden. The summary request still works.
7. Given a person, when they look for a raw download, then there is none. The database refuses `export_my_data()` for them.
8. Given a person asks for a summary, when an owner opens Requests, then the owner can get their data. That read is logged.

## Rules and reasons
- Switches live in `app_settings` as `feature:<name>`. `src/features.ts` holds the list, with a name and what it does.
- The app reads all switches in one call at sign-in and keeps them in memory. A failed read keeps everything on.
- The database refuses new friend links, coach messages and progress photos while their switch is off.
  Barcode scan, weight import, sharing and alerts run on the phone, so for them the app only hides the feature.
- `my_report(from, to)` sums each table on the server. The phone never reads every row.
  "Close to target" means within 10% of that day's calorie target. Warm-up sets and empty workouts are left out.
- India's DPDP Act s.11 gives a right to a summary of your data, not a copy. "Send me a summary of my data" keeps that right,
  even with the report switched off. Owners answer it with `admin_person_data`, which writes to the admin log.
- People can still read their own rows through the API, as the app itself does. This change removes the easy download only.

## Data and privacy
- Migration `20261228000000_feature_switches_report.sql`. DK runs it by hand before merging.
- The privacy policy's "Your rights" now lists My report and the summary request.

## Out of scope
- Moving new sign-ups and food sharing into the feature list. They keep their own rows and rules.

## Tests
| Criterion | Test file |
|---|---|
| 1–3, 7, 8 | `src/db/featureSwitches.test.ts` |
| 1, 2, 6 | `src/features.test.tsx`, `src/admin/switches.test.tsx` |
| 4 | `src/engine/report.test.ts`, `src/features.test.tsx`, `src/db/featureSwitches.test.ts` |
| 7 | `src/account/Account.test.tsx`, `e2e/app.e2e.ts` |
| 8 | `src/admin/Requests.test.tsx` |
