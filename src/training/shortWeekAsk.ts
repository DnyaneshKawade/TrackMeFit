// When the person said No to "count it as your light week?" (T-198), per plan.
// The app waits 7 days before asking again. A per-device setting; storage may be off.

const key = (planId: string) => `tmf:short-week-no:${planId}`

export function readShortWeekNo(planId: string): string | null {
  try {
    return localStorage.getItem(key(planId))
  } catch {
    return null
  }
}

export function saveShortWeekNo(planId: string, today: string): void {
  try {
    localStorage.setItem(key(planId), today)
  } catch {
    // Asked again next time.
  }
}
