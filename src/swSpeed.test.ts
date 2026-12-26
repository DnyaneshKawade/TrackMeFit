// The service worker opens the app from the phone's copy (spec T-299).
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8').replace('const SHELL = []', 'const SHELL = ["/assets/index-a.js"]')

type Handler = (event: Record<string, unknown>) => void

/** Runs sw.js with stand-ins for the browser's worker parts. */
function worker(network: (url: string) => Promise<Response>) {
  const handlers: Record<string, Handler> = {}
  const store = new Map<string, Response>()
  const added: string[] = []
  const cache = {
    put: async (key: string | Request, res: Response) => void store.set(typeof key === 'string' ? key : new URL(key.url).pathname, res),
    add: async (url: string) => {
      added.push(url)
      store.set(url, await network(url))
    },
  }
  const caches = {
    open: async () => cache,
    match: async (key: string | Request) => store.get(typeof key === 'string' ? key : new URL(key.url).pathname)?.clone(),
    keys: async () => [],
    delete: async () => true,
  }
  const self = {
    location: { origin: 'https://app.test' },
    addEventListener: (name: string, fn: Handler) => (handlers[name] = fn),
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() },
  }
  new Function('self', 'caches', 'fetch', source)(self, caches, (req: Request | string) => network(typeof req === 'string' ? req : new URL(req.url).pathname))
  const waits: Promise<unknown>[] = []
  return {
    store,
    added,
    async install() {
      handlers.install({ waitUntil: (p: Promise<unknown>) => waits.push(p) })
      await Promise.all(waits)
    },
    async open(path: string) {
      let answer: Promise<Response> | undefined
      const req = { method: 'GET', mode: 'navigate', url: `https://app.test${path}` }
      handlers.fetch({ request: req, respondWith: (p: Promise<Response>) => (answer = p), waitUntil: (p: Promise<unknown>) => waits.push(p) })
      const res = await answer!
      await Promise.all(waits)
      return res
    },
  }
}

describe('opening from the phone (T-299)', () => {
  it('1. saves the page and main files when it installs', async () => {
    const w = worker(async (url) => new Response(`v1 ${url}`))
    await w.install()
    expect(w.added).toEqual(['/', '/assets/index-a.js'])
  })

  it('2. opens the saved page at once, and saves a fresh copy for next time', async () => {
    let version = 'v1'
    const w = worker(async (url) => new Response(`${version} ${url}`))
    await w.install()
    version = 'v2'
    expect(await (await w.open('/')).text()).toBe('v1 /')
    expect(await (await w.open('/today')).text()).toBe('v2 /')
  })

  it('3. with nothing saved and no connection, it answers with an error, not a hang', async () => {
    const w = worker(async () => {
      throw new Error('offline')
    })
    expect((await w.open('/')).type).toBe('error')
  })

  it('4. plain pages such as the privacy page still come fresh from the network', async () => {
    let version = 'v1'
    const w = worker(async (url) => new Response(`${version} ${url}`))
    await w.install()
    await w.open('/privacy.html')
    version = 'v2'
    expect(await (await w.open('/privacy.html')).text()).toBe('v2 /privacy.html')
  })
})
