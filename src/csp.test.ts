// The content security policy header (spec T-052): the browser loads code and
// data only from our own site and Supabase.
import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const vercel = JSON.parse(read('vercel.json'))
const value: string = vercel.headers
  .find((h: { source: string }) => h.source === '/(.*)')
  .headers.find((h: { key: string }) => h.key === 'Content-Security-Policy').value
const policy = new Map(value.split(';').map((part) => {
  const [name, ...sources] = part.trim().split(/\s+/)
  return [name, sources] as const
}))

describe('content security policy (T-052)', () => {
  it('1. runs only our own scripts, never inline or eval code', () => {
    expect(policy.get('default-src')).toEqual(["'self'"])
    const scripts = policy.get('script-src')!
    expect(scripts[0]).toBe("'self'")
    expect(scripts).not.toContain("'unsafe-inline'")
    expect(scripts).not.toContain("'unsafe-eval'")
    expect(scripts.filter((s) => !s.startsWith("'sha256-"))).toEqual(["'self'"])
  })

  it('2. talks only to our site and Supabase, for data, live chat, photos and sign-in', () => {
    expect(policy.get('connect-src')).toEqual(["'self'", 'https://*.supabase.co', 'wss://*.supabase.co'])
    expect(policy.get('img-src')).toEqual(["'self'", 'data:', 'blob:', 'https://*.supabase.co'])
    expect(policy.get('form-action')).toEqual(["'self'"])
  })

  it('3. blocks plugins, other base addresses and showing the app inside other sites', () => {
    expect(policy.get('object-src')).toEqual(["'none'"])
    expect(policy.get('base-uri')).toEqual(["'self'"])
    expect(policy.get('frame-ancestors')).toEqual(["'none'"])
  })

  it('4. allows the alert keys page script by its hash, so editing it needs a new hash', () => {
    const inline = read('public/alert-keys.html').match(/<script>([\s\S]*?)<\/script>/)![1]
    const hash = `'sha256-${createHash('sha256').update(inline).digest('base64')}'`
    expect(policy.get('script-src')).toContain(hash)
  })
})
