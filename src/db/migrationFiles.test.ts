import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// T-053a: GitHub runs new SQL files with the Supabase CLI after each merge.
const files = readdirSync('supabase/migrations').filter((f) => f.endsWith('.sql')).sort()
const versions = files.map((f) => f.slice(0, 14))
const script = readFileSync('scripts/migrate.sh', 'utf8')
const baseline = /^BASELINE=(\d{14})$/m.exec(script)?.[1]

describe('migration files the Supabase CLI runs', () => {
  it('every file is named as a 14-digit date, then a name, so the CLI can run it', () => {
    for (const f of files) expect(f).toMatch(/^\d{14}_[a-z0-9_]+\.sql$/)
  })

  it('no two files share a date, so each one runs exactly once', () => {
    expect(new Set(versions).size).toBe(versions.length)
  })

  it('the baseline names a real file, so files run by hand are not run again', () => {
    expect(baseline).toBeDefined()
    expect(versions).toContain(baseline)
  })
})
