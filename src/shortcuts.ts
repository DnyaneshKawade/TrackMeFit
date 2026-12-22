// App icon shortcuts (T-214): a long-press on the app icon offers Add food,
// Add water, Start a workout and Log weight. Each opens the app at /?do=...;
// the screen it lands on takes the shortcut once.

export type Shortcut = 'add-food' | 'water' | 'workout' | 'weight'
export type ShortcutTab = 'food' | 'training' | 'progress'

const KNOWN: ReadonlySet<string> = new Set<Shortcut>(['add-food', 'water', 'workout', 'weight'])

/** The shortcut in a page address's search part, or null. */
export function readShortcut(search: string): Shortcut | null {
  const v = new URLSearchParams(search).get('do')
  return v && KNOWN.has(v) ? (v as Shortcut) : null
}

/** The tab a shortcut opens. */
export function tabFor(s: Shortcut): ShortcutTab {
  return s === 'workout' ? 'training' : s === 'weight' ? 'progress' : 'food'
}

let pending: Shortcut | null = null

/** Reads the shortcut once at start, and removes it from the address so a reload doesn't repeat it. */
export function startShortcut(loc: { search: string; pathname: string } = window.location, hist: Pick<History, 'replaceState'> = window.history): Shortcut | null {
  pending = readShortcut(loc.search)
  if (pending) hist.replaceState(null, '', loc.pathname)
  return pending
}

/** True once, for the screen that handles this shortcut. */
export function takeShortcut(s: Shortcut): boolean {
  if (pending !== s) return false
  pending = null
  return true
}
