// Coach habits (spec T-289). Pure, no I/O: streaks and week counts from the
// days a client ticked a habit, each with a plain reason.

export const MAX_HABITS = 3
export const MAX_HABIT_TEXT = 80

export interface Habit {
  id: string
  body: string
  /** Days ticked, as YYYY-MM-DD. */
  done: string[]
}

const shift = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Days in a row up to today. A streak still counts if today isn't ticked yet. */
export function streak(done: string[], today: string): number {
  const days = new Set(done)
  let day = days.has(today) ? today : shift(today, -1)
  let n = 0
  while (days.has(day)) {
    n++
    day = shift(day, -1)
  }
  return n
}

/** Days ticked in the 7 days up to today. */
export function lastWeek(done: string[], today: string): number {
  const from = shift(today, -6)
  return new Set(done.filter((d) => d >= from && d <= today)).size
}

/** One line for the coach about a habit, with the reason. */
export function habitLine(h: Habit, today: string): { text: string; good: boolean } {
  const week = lastWeek(h.done, today)
  const run = streak(h.done, today)
  if (week >= 5) return { text: `${week} of 7 days. ${run} in a row. Praise it.`, good: true }
  if (week === 0) return { text: 'Not done this week. Ask what makes it hard.', good: false }
  return { text: `${week} of 7 days. Make it smaller if it feels hard.`, good: false }
}

/** A problem with a new habit, or null when it is fine. */
export function checkHabit(body: string, count: number): string | null {
  const t = body.trim()
  if (!t) return 'Write the habit first.'
  if (t.length > MAX_HABIT_TEXT) return 'Keep it under 80 letters.'
  if (count >= MAX_HABITS) return 'Three habits at most. Small steps work best.'
  return null
}
