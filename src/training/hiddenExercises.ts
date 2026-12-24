// Planned exercises taken out of one workout (spec T-130). A per-device
// convenience, like the workout clock: storage may be off, and nothing breaks.

const KEY = 'tmf:hidden-exercises'
/** The order exercises were dragged into, per workout (T-171). */
const ORDER_KEY = 'tmf:exercise-order'
/** How the person felt before each workout (T-082m). */
const FEEL_KEY = 'tmf:readiness'
/** Workouts made short with "Only 30 minutes today" (T-231). */
const SHORT_KEY = 'tmf:short-workout'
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

/** How the person felt before this workout (T-082m); empty when not answered. */
export function readFeel(sessionId: string): string | undefined {
  return readAll(FEEL_KEY).find(([id]) => id === sessionId)?.[1][0]
}

/** Keeps this workout's answer on this device; empty clears it. */
export function saveFeel(sessionId: string, feel: string | null): void {
  saveFor(FEEL_KEY, sessionId, feel ? [feel] : [])
}

/** Whether this workout was made short (T-231). */
export const readShort = (sessionId: string): boolean => readAll(SHORT_KEY).some(([id]) => id === sessionId)

export function saveShort(sessionId: string, short: boolean): void {
  saveFor(SHORT_KEY, sessionId, short ? ['1'] : [])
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
