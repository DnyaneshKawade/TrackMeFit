// Balance a big day (spec T-269). After a wedding or a party, a good coach
// doesn't say "you failed". They spread the extra over the next two days,
// a little each day, so the week still adds up. Offered only; nothing
// changes until the person says yes. Coaches' targets are left alone.
// Pure, no I/O.

/** A day counts as big when it is this share over the target... */
export const BIG_SHARE = 0.2
/** ...and at least this many calories over. */
export const BIG_KCAL = 300
/** The extra is spread over this many days. */
export const SPREAD_DAYS = 2
/** Each day goes down by at most this share of the target. */
export const MAX_CUT = 0.15
const STEP = 50

export interface BalanceOffer {
  /** Calories less on each of the next 2 days. */
  less: number
  over: number
  title: string
  reason: string
}

/** The offer after a big yesterday, or null. `floor` is the lowest daily
 * target allowed (1500 men, 1200 women). */
export function balanceOffer(yesterdayKcal: number, targetKcal: number, floor: number): BalanceOffer | null {
  const over = Math.round(yesterdayKcal - targetKcal)
  if (targetKcal <= 0 || over < BIG_KCAL || over < targetKcal * BIG_SHARE) return null
  const room = Math.min(targetKcal * MAX_CUT, targetKcal - floor)
  const less = Math.floor(Math.min(over / SPREAD_DAYS, room) / STEP) * STEP
  // Less than 100 a day is too small to matter.
  if (less < 2 * STEP) return null
  return {
    less,
    over,
    title: `Yesterday was ${over.toLocaleString('en-IN')} calories over`,
    reason: `That's fine. Eat ${less} less today and tomorrow to balance it.`,
  }
}

/** Today's target with an accepted balance, which lasts from `from` for 2 days. */
export function balancedKcal(targetKcal: number, day: string, accepted: { from: string; less: number } | null): number {
  if (!accepted) return targetKcal
  const days = Math.round((Date.parse(day) - Date.parse(accepted.from)) / 86_400_000)
  return days >= 0 && days < SPREAD_DAYS ? targetKcal - accepted.less : targetKcal
}
