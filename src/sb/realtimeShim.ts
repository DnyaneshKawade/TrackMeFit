// Supabase live updates (Realtime), loaded when a chat first listens (T-172).
// The Supabase client makes its live part at start; this stand-in keeps that
// cheap. A channel records its `on` calls and sets up the real channel when
// `subscribe` is called.

type Real = typeof import('@supabase/realtime-js')
type RealClient = InstanceType<Real['RealtimeClient']>
type RealChannel = ReturnType<RealClient['channel']>

let real: Promise<Real> | null = null
const load = () => (real ??= import('@supabase/realtime-js'))

class LazyChannel {
  private calls: unknown[][] = []
  real: RealChannel | null = null
  removed = false

  constructor(
    private client: RealtimeClient,
    readonly topic: string,
    private opts: unknown,
  ) {}

  on(...args: unknown[]) {
    this.calls.push(args)
    return this
  }

  subscribe(callback?: (...a: unknown[]) => void) {
    void this.client.ready().then((c) => {
      if (this.removed) return
      const ch = c.channel(this.topic, this.opts as never) as unknown as { on: (...a: unknown[]) => unknown; subscribe: (cb?: unknown) => unknown }
      for (const args of this.calls) ch.on(...args)
      this.real = ch as unknown as RealChannel
      ch.subscribe(callback)
    })
    return this
  }

  async unsubscribe() {
    this.removed = true
    return this.real ? this.real.unsubscribe() : 'ok'
  }
}

export class RealtimeClient {
  private client: Promise<RealClient> | null = null
  private auth: unknown[] | null = null
  private channels: LazyChannel[] = []

  constructor(
    private url: string,
    private options: unknown,
  ) {}

  ready() {
    return (this.client ??= load().then((m) => {
      const c = new m.RealtimeClient(this.url, this.options as never)
      if (this.auth) void (c.setAuth as (...a: unknown[]) => unknown)(...this.auth)
      return c
    }))
  }

  /** Kept for when the real client starts, or passed on if it has. */
  async setAuth(...args: unknown[]) {
    this.auth = args
    if (this.client) await ((await this.client).setAuth as (...a: unknown[]) => Promise<void>)(...args)
  }

  channel(topic: string, opts?: unknown) {
    const ch = new LazyChannel(this, topic, opts)
    this.channels.push(ch)
    return ch
  }

  getChannels() {
    return [...this.channels]
  }

  async removeChannel(ch: LazyChannel) {
    ch.removed = true
    this.channels = this.channels.filter((c) => c !== ch)
    if (!this.client || !ch.real) return 'ok'
    return (await this.client).removeChannel(ch.real)
  }

  async removeAllChannels() {
    const all = [...this.channels]
    return Promise.all(all.map((c) => this.removeChannel(c)))
  }
}
