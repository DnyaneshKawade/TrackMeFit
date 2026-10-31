// The Supabase storage and live-update stand-ins load the real code only
// when first used (spec T-172).
import { describe, expect, it, vi } from 'vitest'

const made = vi.hoisted(() => ({ realtime: [] as unknown[][], storage: [] as unknown[][], calls: [] as string[] }))

vi.mock('@supabase/realtime-js', () => ({
  RealtimeClient: class {
    constructor(...args: unknown[]) {
      made.realtime.push(args)
    }
    setAuth(token?: string) {
      made.calls.push(`auth ${token ?? 'none'}`)
    }
    channel(topic: string) {
      made.calls.push(`channel ${topic}`)
      const ch = {
        on: (type: string) => (made.calls.push(`on ${type}`), ch),
        subscribe: () => (made.calls.push('subscribe'), ch),
        unsubscribe: async () => 'ok',
      }
      return ch
    }
    async removeChannel() {
      made.calls.push('remove')
      return 'ok'
    }
  },
}))
vi.mock('@supabase/storage-js', () => ({
  StorageClient: class {
    constructor(...args: unknown[]) {
      made.storage.push(args)
    }
    from(bucket: string) {
      return { createSignedUrls: async (paths: string[]) => ({ data: paths.map((p) => `${bucket}/${p}`), error: null }) }
    }
  },
}))

import { RealtimeClient } from './realtimeShim'
import { StorageClient } from './storageShim'

describe('lean Supabase parts (T-172)', () => {
  it('1. storage loads only on the first file call, then runs it', async () => {
    const s = new StorageClient('https://x/storage/v1', {}, fetch)
    const bucket = s.from('photos') as { createSignedUrls: (p: string[]) => Promise<{ data: string[] }> }
    expect(made.storage).toEqual([])
    expect((await bucket.createSignedUrls(['a.jpg'])).data).toEqual(['photos/a.jpg'])
    expect(await s.from('certs')).toBeTruthy() // a bucket is not a promise
    await (s.from('certs') as { createSignedUrls: (p: string[]) => Promise<unknown> }).createSignedUrls([])
    expect(made.storage).toHaveLength(1)
  })

  it('2. live updates load on the first subscribe, with the sign-in and every listener; removing works before and after', async () => {
    const rt = new RealtimeClient('wss://x/realtime/v1', { params: { apikey: 'k' } })
    await rt.setAuth('token-1')
    const early = rt.channel('chat:a').on('postgres_changes', {}, () => {})
    await rt.removeChannel(early)
    expect(made.realtime).toEqual([])
    const ch = rt.channel('chat:b').on('postgres_changes', {}, () => {}).subscribe()
    // The real code loads with a dynamic import, which can take more than one tick on a busy machine.
    await vi.waitFor(() => expect(made.realtime).toHaveLength(1))
    expect(made.calls).toEqual(['auth token-1', 'channel chat:b', 'on postgres_changes', 'subscribe'])
    expect(rt.getChannels()).toEqual([ch])
    await rt.removeChannel(ch)
    expect(made.calls.at(-1)).toBe('remove')
    expect(rt.getChannels()).toEqual([])
  })
})
