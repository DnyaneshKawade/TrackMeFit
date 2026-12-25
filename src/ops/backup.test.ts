import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// T-228: nightly encrypted database backup. A fake `supabase` stands in for
// the real CLI, so the test needs no database and no network.
const script = resolve('scripts/backup.sh')
const workflow = readFileSync('.github/workflows/backup.yml', 'utf8')
const PASS = 'test passphrase that is long enough'

function fakeCli(dir: string, fail = false): string {
  const bin = join(dir, 'bin')
  execFileSync('mkdir', ['-p', bin])
  const body = fail
    ? '#!/usr/bin/env bash\nexit 3\n'
    : '#!/usr/bin/env bash\na="$*"\nwhile [ $# -gt 0 ]; do case "$1" in -f) f="$2"; shift;; esac; shift; done\necho "-- plain sql secret-row $a" > "$f"\n'
  writeFileSync(join(bin, 'supabase'), body)
  chmodSync(join(bin, 'supabase'), 0o755)
  return bin
}

function run(env: Record<string, string>, fail = false) {
  const dir = mkdtempSync(join(tmpdir(), 'tmf-backup-'))
  const bin = fakeCli(dir, fail)
  const out = join(dir, 'out')
  const r = spawnSync('bash', [script], {
    cwd: dir,
    encoding: 'utf8',
    env: { PATH: `${bin}:${process.env.PATH}`, BACKUP_DIR: out, ...env },
  })
  let files: string[] = []
  try {
    files = readdirSync(out)
  } catch {
    files = []
  }
  return { r, dir, out, files }
}

function decrypt(file: string, pass: string) {
  return spawnSync('openssl', ['enc', '-d', '-aes-256-cbc', '-pbkdf2', '-iter', '600000', '-in', file, '-pass', 'env:P'], {
    env: { ...process.env, P: pass },
  })
}

describe('nightly encrypted backup (T-228)', () => {
  it('1. without the secrets, no backup is made and the job still passes', () => {
    const { r, files } = run({ SUPABASE_DB_URL: 'postgres://x' })
    expect(r.status).toBe(0)
    expect(r.stdout).toContain('no backup was made')
    expect(files).toEqual([])
  })

  it('2. with the secrets, one locked file is made and it holds no plain SQL', () => {
    const { r, out, files } = run({ SUPABASE_DB_URL: 'postgres://x', BACKUP_PASSPHRASE: PASS })
    expect(r.status).toBe(0)
    expect(files).toHaveLength(1)
    expect(files[0]).toMatch(/^trackmefit-\d{4}-\d{2}-\d{2}\.tar\.gz\.enc$/)
    const bytes = readFileSync(join(out, files[0]))
    expect(bytes.includes(Buffer.from('secret-row'))).toBe(false)
    expect(r.stdout).not.toContain('postgres://x')
  })

  it('3. the right passphrase opens roles, schema and data; a wrong one does not', () => {
    const { dir, out, files } = run({ SUPABASE_DB_URL: 'postgres://x', BACKUP_PASSPHRASE: PASS })
    const file = join(out, files[0])
    const ok = decrypt(file, PASS)
    expect(ok.status).toBe(0)
    const tar = join(dir, 'b.tar.gz')
    writeFileSync(tar, ok.stdout)
    const list = execFileSync('tar', ['-tzf', tar], { encoding: 'utf8' }).trim().split('\n').sort()
    expect(list).toEqual(['data.sql', 'roles.sql', 'schema.sql'])
    const data = execFileSync('tar', ['-xzOf', tar, 'data.sql'], { encoding: 'utf8' })
    expect(data).toContain('--data-only --use-copy')
    expect(decrypt(file, 'wrong passphrase').status).not.toBe(0)
  })

  it('4. when the dump fails, the job fails and leaves no file', () => {
    const { r, files } = run({ SUPABASE_DB_URL: 'postgres://x', BACKUP_PASSPHRASE: PASS }, true)
    expect(r.status).not.toBe(0)
    expect(files).toEqual([])
  })

  it('5. the job runs each night, keeps copies 30 days and only reads the repo', () => {
    expect(workflow).toMatch(/cron: '30 21 \* \* \*'/)
    expect(workflow).toContain('retention-days: 30')
    expect(workflow).toMatch(/permissions:\n\s+contents: read/)
    expect(workflow).toContain('secrets.BACKUP_PASSPHRASE')
    expect(workflow).toContain('path: backup/*.enc')
  })

  it('6. no backup runs while the repo is public', () => {
    expect(workflow).toContain('if: github.event.repository.private == true')
  })
})
