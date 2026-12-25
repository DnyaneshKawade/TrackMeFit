# T-228: Nightly encrypted database backup

Status: built
Task: [T-228](../tasks/TASKS.md)

## Problem
We are going live on Supabase Free, which keeps no backup we can download. If the database is lost or a bad change wipes rows, real people lose their logs. We need our own copy every night, at no cost.

## Acceptance criteria
1. Given the secrets are not set, when the job runs, then no backup is made and the job still passes.
2. Given the secrets are set, when the job runs, then one locked file is made and it holds no plain SQL.
3. Given a backup file, when it is opened with the right passphrase, then it holds roles, schema and data; a wrong passphrase does not open it.
4. Given the dump fails, when the job runs, then the job fails and leaves no file.
5. Given the workflow, then it runs each night at 03:00 India time, keeps copies 30 days and only reads the repo.
6. Given the repo is public, when the night comes, then no backup runs and nothing is stored.

## Rules and reasons
- Three files (roles, schema, data) follow Supabase's own guide for moving a database, so a restore uses steps Supabase supports.
- The pack is locked with AES-256 and a long passphrase kept only in GitHub secrets and with DK. Run files of a public repo can be downloaded by others, so they must never be plain. While the repo is public, the job does not run at all.
- Copies are kept as GitHub run files for 30 days. This needs no new account. Cloudflare's free file storage can replace it later.

## Data and privacy
- Reads every table through `SUPABASE_DB_URL` (already set for migrations). No table or column changes.
- Only DK holds the passphrase. Plain SQL stays in a temporary folder on the runner and is deleted at the end.
- The script never prints the database address or any row.

## Edge cases
- Empty dump file: the job stops and fails, so DK gets an email.
- Two runs at once: the `backup` group runs them one after another.
- Private repo: one run is about 2 minutes, so about 60 of the 2,000 free minutes a month.

## Out of scope
- Photos in Supabase Storage (only the database is copied).
- Automatic restore. Restore steps are in [docs/backups.md](../docs/backups.md).

## Tests
| Criterion | Test file |
|---|---|
| 1-6 | `src/ops/backup.test.ts` |
