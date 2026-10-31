// Supabase file storage, loaded the first time a file is used (T-172).
// The Supabase client makes its storage part at start; this stand-in keeps
// that cheap and loads the real code on the first call. Only file buckets
// (`from(bucket)`) are used by the app, and all their calls return promises.

type Real = typeof import('@supabase/storage-js')
type Args = ConstructorParameters<Real['StorageClient']>

let real: Promise<Real> | null = null
const load = () => (real ??= import('@supabase/storage-js'))

export class StorageClient {
  private args: Args
  private client: Promise<InstanceType<Real['StorageClient']>> | null = null

  constructor(...args: Args) {
    this.args = args
  }

  private ready() {
    return (this.client ??= load().then((m) => new m.StorageClient(...this.args)))
  }

  /** Each call on the bucket waits for the real code, then runs. */
  from(bucket: string) {
    return new Proxy(
      {},
      {
        // Not a promise itself, so `await` on the bucket leaves it alone.
        get: (_, method: string) =>
          method === 'then'
            ? undefined
            : async (...a: unknown[]) => {
                const files = (await this.ready()).from(bucket) as unknown as Record<string, (...x: unknown[]) => unknown>
                return files[method](...a)
              },
      },
    )
  }
}

/** Re-exported by the Supabase client; the app never checks for it. */
export class StorageApiError extends Error {}
