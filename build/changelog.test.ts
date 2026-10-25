import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { appVersion, changesPage, cleanTitle, isAppChange, parseLog } from './changelog'

// The version and "What's new" page (spec T-056).

const LOG = `# Work log

## 2026-10-25: T-055 screen reader checks
- Lint now checks screen reader rules.
- Tests: \`src/a11y.test.tsx\` (5).

## 2026-10-25: copyright check
- No copyright problems found.
- No code change. No tests.

## 2026-10-24: Ready-made workout plans (T-135)
- A list of 16 plans.

## 2026-10-24: new tasks T-135 to T-145
- Added tasks.
`

describe('version and what is new (T-056)', () => {
  it('1. the version is the newest log day and how many entries it has', () => {
    const entries = parseLog(LOG)
    expect(entries.map((e) => e.date)).toEqual(['2026-10-25', '2026-10-25', '2026-10-24', '2026-10-24'])
    expect(entries[0].lines).toEqual(['Lint now checks screen reader rules.', 'Tests: `src/a11y.test.tsx` (5).'])
    expect(appVersion(entries)).toBe('2026.10.25.2')
    expect(appVersion([])).toBe('0.0.0')
  })

  it('2. titles lose task numbers, and planning notes stay off the page', () => {
    expect(cleanTitle('T-055 screen reader checks')).toBe('Screen reader checks')
    expect(cleanTitle('Ready-made workout plans (T-135)')).toBe('Ready-made workout plans')
    expect(cleanTitle('Specs for diet rules (T-057, T-058)')).toBe('Specs for diet rules')
    expect(cleanTitle('Fix the ring (T-156 follow-up)')).toBe('Fix the ring')
    expect(parseLog(LOG).filter(isAppChange).map((e) => cleanTitle(e.title))).toEqual(['Screen reader checks', 'Ready-made workout plans'])
  })

  it('3. the page lists changes by day, newest first, with the version and no scripts', () => {
    const html = changesPage(parseLog(LOG))
    expect(html.startsWith('<!doctype html>')).toBe(true)
    expect(html).not.toMatch(/<script/i)
    expect(html).toContain('<p class="muted">Version 2026.10.25.2.</p>')
    expect(html.indexOf('25 October 2026')).toBeLessThan(html.indexOf('24 October 2026'))
    expect(html).toContain('<li>Screen reader checks</li>')
    expect(html).not.toContain('copyright')
    expect(html).not.toContain('src/')
  })

  it('4. the build uses the real log, and every heading in it reads', () => {
    const entries = parseLog(readFileSync('tasks/LOG.md', 'utf8'))
    expect(entries.length).toBe(readFileSync('tasks/LOG.md', 'utf8').match(/^## /gm)!.length)
    expect(appVersion(entries)).toMatch(/^\d{4}\.\d{2}\.\d{2}\.\d+$/)
    expect(readFileSync('vite.config.ts', 'utf8')).toContain("writeFileSync(resolve(outDir, 'changes.html'), changesPage(log))")
  })
})
