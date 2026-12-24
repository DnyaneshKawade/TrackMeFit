// A small least-recently-used cache (spec T-244). A Map keeps insertion
// order, so the first key is always the oldest: reading a key moves it to
// the end, and the oldest drops out when the cache is full.

export class Lru<K, V> {
  private map = new Map<K, V>()
  constructor(private readonly cap: number) {}

  get(key: K): V | undefined {
    const v = this.map.get(key)
    if (v === undefined) return undefined
    this.map.delete(key)
    this.map.set(key, v)
    return v
  }

  set(key: K, value: V): void {
    this.map.delete(key)
    this.map.set(key, value)
    if (this.map.size > this.cap) this.map.delete(this.map.keys().next().value as K)
  }

  get size(): number {
    return this.map.size
  }
}
