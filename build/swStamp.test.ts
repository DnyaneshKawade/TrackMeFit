import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { buildId, shellFiles, stampServiceWorker } from './swStamp'

const sw = readFileSync(new URL('../public/sw.js', import.meta.url)).toString()

describe('service worker cache name per build', () => {
  it('changes when the built files change, not when their order does', () => {
    const a = buildId(['assets/index-abc.js', 'assets/index-def.css'])
    expect(a).toMatch(/^[0-9a-f]{10}$/)
    expect(buildId(['assets/index-def.css', 'assets/index-abc.js'])).toBe(a)
    expect(buildId(['assets/index-xyz.js', 'assets/index-def.css'])).not.toBe(a)
  })
  it('stamps the cache name in the real sw.js and nothing else', () => {
    const out = stampServiceWorker(sw, '0123456789')
    expect(out).toContain("const CACHE = 'tmf-0123456789'")
    expect(out.replace("'tmf-0123456789'", "'tmf-v1'")).toBe(sw)
  })
  it('stamps the main files to save at install (T-299)', () => {
    const out = stampServiceWorker(sw, '0123456789', ['/assets/index-abc.js'])
    expect(out).toContain('const SHELL = ["/assets/index-abc.js"]')
    expect(() => stampServiceWorker("const CACHE = 'tmf-v1'", 'x')).toThrow(/SHELL/)
  })
  it('saves scripts, styles and Latin fonts, but not big data or admin files (T-299)', () => {
    const files = [
      { name: 'assets/index-a.js', bytes: 380_000 },
      { name: 'assets/Today-b.js', bytes: 20_000 },
      { name: 'assets/index-c.css', bytes: 30_000 },
      { name: 'assets/catalogueData-d.js', bytes: 150_000 },
      { name: 'assets/Admin-e.js', bytes: 30_000 },
      { name: 'assets/inter-latin-wght-normal-f.woff2', bytes: 48_000 },
      { name: 'assets/inter-greek-wght-normal-g.woff2', bytes: 20_000 },
      { name: 'ask/meta.json', bytes: 1_000 },
      { name: 'index.html', bytes: 2_000 },
    ]
    expect(shellFiles(files)).toEqual(['/assets/Today-b.js', '/assets/index-a.js', '/assets/index-c.css', '/assets/inter-latin-wght-normal-f.woff2'])
    expect(shellFiles(files, 100_000)).not.toContain('/assets/index-a.js')
  })
  it('fails the build if sw.js loses its cache line', () => {
    expect(() => stampServiceWorker('self.addEventListener()', 'x')).toThrow(/CACHE/)
  })
})
