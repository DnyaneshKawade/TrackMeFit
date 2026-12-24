// The welcome page on a first visit (spec T-224b). A person who is signed out
// and has never seen it on this phone goes to /welcome.html once. Its "Start
// free" button comes back to "/#start", which opens "Create account".

export const SEEN_KEY = 'tmf-welcomed'
export const START_HASH = '#start'

interface Store {
  getItem(k: string): string | null
  setItem(k: string, v: string): void
}

/** True when this visit should show the welcome page first. Marks it seen. */
export function showWelcomeFirst(store: Store, hash: string, built: boolean): boolean {
  try {
    if (hash === START_HASH || store.getItem(SEEN_KEY)) {
      store.setItem(SEEN_KEY, '1')
      return false
    }
    // The page is written at build time, so only a built app has it.
    if (!built) return false
    store.setItem(SEEN_KEY, '1')
    return true
  } catch {
    // No storage (private mode): skip it rather than show it every time.
    return false
  }
}
