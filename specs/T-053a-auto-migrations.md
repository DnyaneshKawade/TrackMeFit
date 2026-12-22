# T-053a: SQL files run on Supabase after each merge

Status: built
Task: [T-053a](../tasks/TASKS.md)

## Problem
DK ran every new SQL file by hand in the SQL Editor. It was easy to forget one, and hard to check which ones ran.

## Acceptance criteria
1. Given the secret is set, when a merge to main adds a migration, then GitHub runs only the new files, in name order.
2. Given the database has no migration list yet, when the first run starts, then files up to the baseline are marked done and not run again.
3. Given a file fails, when the run stops, then the run is red and later files don't run.
4. Given no secret, when the workflow runs, then it changes nothing and says why.
5. Every file is named as a 14-digit date and a name, and no two share a date.

## Rules and reasons
- The baseline is `20261228000000`. DK checked on 22 Dec 2026 that the newest three files had run.
- Migrations still must work with the code already live, because the app deploys at the same time.

## Data and privacy
- No table changes. The CLI keeps its list in `supabase_migrations.schema_migrations`.
- The connection string is a GitHub secret. It is never in the repository, and pull requests from forks can't read it.

## Edge cases
- Two merges close together: runs wait for each other (`concurrency: database`).
- GitHub can't reach Supabase's direct address, so the secret uses the Session pooler.

## Out of scope
A separate preview database (T-053). Edge function deploys.

## Tests
| Criterion | Test |
|---|---|
| 1 to 4 | `scripts/migrate.sh` tried on a local Postgres 16 with Supabase CLI 3.7.0 (log in `tasks/LOG.md`) |
| 5 | `src/db/migrationFiles.test.ts` |
