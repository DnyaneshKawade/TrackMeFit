// Install-on-phone and hosting settings.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { registerServiceWorker } from './registerSw'

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url))
const pngSize = (p: string) => {
  const b = read(p)
  expect(b.subarray(1, 4).toString()).toBe('PNG')
  return [b.readUInt32BE(16), b.readUInt32BE(20)]
}

describe('installable app', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest').toString())

  it('has the manifest fields phones need to install it', () => {
    expect(manifest).toMatchObject({ name: 'Track Me Fit', start_url: '/', display: 'standalone' })
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/)
  })
  it('ships every icon it lists, at the stated size, including a maskable one', () => {
    for (const icon of manifest.icons) {
      const [w, h] = pngSize(`public${icon.src}`)
      expect(`${w}x${h}`).toBe(icon.sizes)
    }
    expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true)
    expect(pngSize('public/apple-touch-icon.png')).toEqual([180, 180])
  })
  it('has store-ready fields and phone screenshots at the stated size (T-219)', () => {
    expect(manifest).toMatchObject({ id: '/', lang: 'en-IN', orientation: 'portrait' })
    expect(manifest.categories).toContain('fitness')
    expect(manifest.screenshots.length).toBeGreaterThanOrEqual(3)
    for (const s of manifest.screenshots) {
      const [w, h] = pngSize(`public${s.src}`)
      expect(`${w}x${h}`).toBe(s.sizes)
      expect(s.form_factor).toBe('narrow')
      expect(s.label.length).toBeGreaterThan(0)
    }
  })
  it('links the manifest and icons from the page', () => {
    const html = read('index.html').toString()
    for (const href of ['/manifest.webmanifest', '/icon.svg', '/apple-touch-icon.png']) expect(html).toContain(`href="${href}"`)
  })
  it('only registers the service worker in production builds with support for it', () => {
    expect(registerServiceWorker({ serviceWorker: {} } as Navigator, false)).toBe(false)
    expect(registerServiceWorker({} as Navigator, true)).toBe(false)
    const registered: string[] = []
    let onLoad = () => {}
    const nav = { serviceWorker: { register: (url: string) => (registered.push(url), Promise.resolve()) } } as unknown as Navigator
    expect(registerServiceWorker(nav, true, { addEventListener: (_: string, fn: () => void) => (onLoad = fn) } as never)).toBe(true)
    onLoad()
    expect(registered).toEqual(['/sw.js'])
  })
})

describe('hosting', () => {
  const vercel = JSON.parse(read('vercel.json').toString())
  const rewrite = new RegExp(`^${vercel.rewrites[0].source.replace('/(', '/(?:')}$`)

  it('sends app paths to the app but leaves built files and icons alone', () => {
    expect(rewrite.test('/privacy.html')).toBe(false)
    expect(rewrite.test('/delete-account.html')).toBe(false)
    expect(rewrite.test('/terms.html')).toBe(false)
    expect(rewrite.test('/changes.html')).toBe(false)
    expect(rewrite.test('/')).toBe(true)
    expect(rewrite.test('/training')).toBe(true)
    expect(rewrite.test('/assets/index-abc.js')).toBe(false)
    expect(rewrite.test('/sw.js')).toBe(false)
    expect(rewrite.test('/icon-192.png')).toBe(false)
  })
  const headersFor = (source: string): { key: string; value: string }[] =>
    vercel.headers.find((h: { source: string }) => h.source === source).headers

  it('never caches the service worker or manifest, so updates reach phones', () => {
    expect(headersFor('/sw.js')).toEqual([{ key: 'Cache-Control', value: 'no-cache' }])
    expect(headersFor('/manifest.webmanifest')).toEqual([{ key: 'Cache-Control', value: 'no-cache' }])
  })
  it('caches built files for a year, since their names change with their content', () => {
    expect(headersFor('/assets/(.*)')).toEqual([{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }])
  })
  it('sends security headers on every response', () => {
    const keys = Object.fromEntries(headersFor('/(.*)').map((h) => [h.key, h.value]))
    expect(keys['X-Content-Type-Options']).toBe('nosniff')
    expect(keys['X-Frame-Options']).toBe('DENY')
    expect(keys['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    expect(keys['Permissions-Policy']).toContain('microphone=(self)')
    expect(keys['Permissions-Policy']).toContain('geolocation=()')
  })
})

describe('service worker pages (T-077)', () => {
  /** Runs sw.js with a fake browser and returns where each page was saved. */
  async function navigate(path: string) {
    const saved: string[] = []
    const listeners: Record<string, (e: unknown) => void> = {}
    const self = { location: { origin: 'https://app.test' }, addEventListener: (t: string, fn: (e: unknown) => void) => (listeners[t] = fn) }
    const caches = { open: async () => ({ put: async (key: string) => void saved.push(key) }), match: async () => undefined, keys: async () => [] }
    const fetch = async () => ({ ok: true, clone: () => ({}) })
    new Function('self', 'caches', 'fetch', read('public/sw.js').toString())(self, caches, fetch)
    let reply: Promise<unknown> = Promise.resolve()
    const waits: Promise<unknown>[] = []
    listeners.fetch({
      request: { method: 'GET', url: `https://app.test${path}`, mode: 'navigate' },
      respondWith: (p: Promise<unknown>) => (reply = p),
      waitUntil: (p: Promise<unknown>) => waits.push(p),
    })
    await reply
    await Promise.all(waits)
    await new Promise((r) => setTimeout(r, 0))
    return saved
  }

  it('3. the privacy page keeps its own copy, so the app page is not replaced', async () => {
    expect(await navigate('/privacy.html')).toEqual(['/privacy.html'])
    expect(await navigate('/delete-account.html')).toEqual(['/delete-account.html'])
    expect(await navigate('/')).toEqual(['/'])
    expect(await navigate('/training')).toEqual(['/'])
  })
})

describe('phone alerts in the service worker (T-163)', () => {
  it('8. a push shows the alert, and a tap opens the app', async () => {
    const listeners: Record<string, (e: unknown) => void> = {}
    const shown: [string, { body: string; tag: string }][] = []
    const opened: string[] = []
    const self = {
      location: { origin: 'https://app.test' },
      addEventListener: (t: string, fn: (e: unknown) => void) => (listeners[t] = fn),
      registration: { showNotification: async (title: string, o: { body: string; tag: string }) => void shown.push([title, o]) },
      clients: { matchAll: async () => [], openWindow: async (u: string) => void opened.push(u) },
    }
    new Function('self', 'caches', 'fetch', read('public/sw.js').toString())(self, {}, async () => ({}))
    let wait: Promise<unknown> = Promise.resolve()
    const payload = { title: 'Time to log food', body: 'Log today’s food now. It takes one minute.', kind: 'food', url: '/' }
    listeners.push({ data: { json: () => payload }, waitUntil: (p: Promise<unknown>) => (wait = p) })
    await wait
    expect(shown).toEqual([['Time to log food', expect.objectContaining({ body: payload.body, tag: 'food' })]])
    let closed = false
    listeners.notificationclick({ notification: { close: () => (closed = true), data: { url: '/' } }, waitUntil: (p: Promise<unknown>) => (wait = p) })
    await wait
    expect(closed).toBe(true)
    expect(opened).toEqual(['/'])
  })
})

describe('alert keys page (T-163b)', () => {
  it('19. makes keys on the device only: no outside scripts, no network, not indexed', () => {
    const html = read('public/alert-keys.html').toString()
    expect(html).toContain('<meta name="robots" content="noindex">')
    expect(html).not.toMatch(/<script[^>]+src=|fetch\(|XMLHttpRequest|https?:\/\//)
    expect(html).toContain("namedCurve: 'P-256'")
  })
})
