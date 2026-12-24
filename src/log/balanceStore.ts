// The person's answer to "balance a big day" (spec T-269), kept on this phone.

export interface Balance {
  from: string
  less: number
}

const key = (userId: string | undefined) => `tmf-balance:${userId ?? ''}`
const noKey = (userId: string | undefined) => `tmf-balance-no:${userId ?? ''}`

export function readBalance(userId: string | undefined): Balance | null {
  try {
    const raw = localStorage.getItem(key(userId))
    return raw ? (JSON.parse(raw) as Balance) : null
  } catch {
    return null
  }
}

export function saveBalance(userId: string | undefined, b: Balance): Balance {
  try {
    localStorage.setItem(key(userId), JSON.stringify(b))
  } catch {
    // Private mode: it lasts for this visit.
  }
  return b
}

/** The day the person said no, so the card stays away that day. */
export function readBalanceNo(userId: string | undefined): string | null {
  try {
    return localStorage.getItem(noKey(userId))
  } catch {
    return null
  }
}

export function saveBalanceNo(userId: string | undefined, day: string): string {
  try {
    localStorage.setItem(noKey(userId), day)
  } catch {
    // Private mode.
  }
  return day
}
