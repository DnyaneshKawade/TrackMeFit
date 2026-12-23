Before:

After:

How:

## Checklist
- [ ] Spec in `specs/` for a new feature, or a link to it (see `specs/README.md`)
- [ ] Tests written with the code; `npm run check` passes
- [ ] `tasks/TASKS.md` and `tasks/LOG.md` updated
- [ ] Database change: new migration in `supabase/migrations/` (runs by itself after merge), privacy rules tested in `src/db/rls.test.ts`
- [ ] No secrets, no service keys, food records keep `source` and `state`
