// Planned exercises taken out of one workout (spec T-130). A per-device
// convenience, like the workout clock: storage may be off, and nothing breaks.

const KEY = 'tmf:hidden-exercises'
/** The order exercises were dragged into, per workout (T-171). */
const ORDER_KEY = 'tmf:exercise-order'
/** Workouts whose removed exercises are kept; older ones are dropped. */
export const KEEP_WORKOUTS = 10

type Saved = [string, string[]][]

function readAll(key = KEY): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown
    return Array.isArray(v) ? (v as Saved) : []
  } catch {
    return []
  }
}

/** Exercise ids removed from this workout on this device. */
export function readHidden(sessionId: string): string[] {
  return readAll().find(([id]) => id === sessionId)?.[1] ?? []
}

/** Keeps this workout's removed exercises, newest last. */
export function saveHidden(sessionId: string, ids: string[]): void {
  saveFor(KEY, sessionId, ids)
}

/** Exercise ids in the order they were dragged into for this workout. */
export function readOrder(sessionId: string): string[] {
  return readAll(ORDER_KEY).find(([id]) => id === sessionId)?.[1] ?? []
}

/** Keeps this workout's exercise order on this device. */
export function saveOrder(sessionId: string, ids: string[]): void {
  saveFor(ORDER_KEY, sessionId, ids)
}

function saveFor(key: string, sessionId: string, ids: string[]): void {
  const rest = readAll(key).filter(([id]) => id !== sessionId)
  const next = ids.length ? [...rest, [sessionId, ids] as [string, string[]]] : rest
  try {
    localStorage.setItem(key, JSON.stringify(next.slice(-KEEP_WORKOUTS)))
  } catch {
    // Not kept; the change lasts until the page reloads.
  }
}
