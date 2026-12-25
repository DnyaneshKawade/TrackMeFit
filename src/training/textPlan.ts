// Text to plan (spec T-288): a coach pastes a plan as text, like
// "Push day: bench 4x8, incline press 3x10-12", and gets workout days.
// Our own reader, no outside AI. Pure: the exercise matcher is passed in.

import { MAX_DAYS, type PlanDay } from './types'

export interface TextPlan {
  days: PlanDay[]
  /** Exercise names we could not find; the coach adds these by hand. */
  unknown: string[]
  /** A plain sentence on what was found. */
  reason: string
}

const BULLET = /^\s*(?:[-*•>]+|\d{1,2}[.)])\s*/
// "Bench press 4x8", "squat 3 x 8-12", "rows 3*10", "curls 3 sets of 12 reps", "plank 3x30 sec"
const EXERCISE = /^(.+?)[\s:–-]+(\d{1,2})\s*(?:x|×|\*|sets?\s*(?:of|x)?)\s*(\d{1,3})(?:\s*(?:-|–|to)\s*(\d{1,3}))?\s*(?:reps?|sec|secs|seconds|s)?\.?$/i

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

interface Line {
  name: string
  sets: number
  repMin: number
  repMax: number
}

function readExercise(raw: string): Line | null {
  const m = EXERCISE.exec(raw.replace(BULLET, '').trim())
  if (!m || /[:,;]/.test(m[1])) return null
  const a = Number(m[3])
  const b = m[4] ? Number(m[4]) : a
  return { name: m[1].trim(), sets: clamp(Number(m[2]), 1, 10), repMin: clamp(Math.min(a, b), 1, 100), repMax: clamp(Math.max(a, b), 1, 100) }
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

/** Reads pasted text into plan days. `match` maps names to exercise ids, or null. */
export function readPlanText(text: string, match: (names: string[]) => Map<string, string | null>): TextPlan {
  const groups: { name: string; lines: Line[] }[] = []
  const current = () => {
    if (groups.length === 0) groups.push({ name: 'Day 1', lines: [] })
    return groups[groups.length - 1]
  }
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const ex = readExercise(line)
    if (ex) {
      current().lines.push(ex)
      continue
    }
    // "Push day: bench 4x8, rows 3x10" puts the day and its exercises on one line.
    const colon = line.indexOf(':')
    const head = (colon >= 0 ? line.slice(0, colon) : line).replace(BULLET, '').trim().slice(0, 40)
    const rest = colon >= 0 ? line.slice(colon + 1) : ''
    const inline = rest.split(/[,;]/).map((p) => readExercise(p.trim())).filter((x): x is Line => !!x)
    if (head && groups.length < MAX_DAYS) groups.push({ name: head, lines: inline })
  }

  const used = groups.filter((g) => g.lines.length > 0)
  const ids = match([...new Set(used.flatMap((g) => g.lines.map((l) => l.name)))])
  const unknown = new Set<string>()
  const days: PlanDay[] = used.slice(0, MAX_DAYS).map((g, i) => ({
    dayIndex: i,
    name: g.name,
    exercises: g.lines.flatMap((l) => {
      const id = ids.get(l.name)
      if (!id) {
        unknown.add(l.name)
        return []
      }
      return [{ exerciseId: id, sets: l.sets, repMin: l.repMin, repMax: l.repMax }]
    }),
  }))
  const count = days.reduce((n, d) => n + d.exercises.length, 0)
  const reason =
    days.length === 0
      ? 'Nothing found. Write each exercise like: Bench press 4x8.'
      : `Found ${plural(days.length, 'day')} and ${plural(count, 'exercise')}.${unknown.size ? ` Add ${unknown.size} by hand.` : ''}`
  return { days, unknown: [...unknown], reason }
}

/** Coaches often write "bench press" for the barbell one: try that, then dumbbell. */
export function preferBarbell(match: (names: string[]) => Map<string, string | null>) {
  return (names: string[]) => {
    const out = match(names)
    const missing = names.filter((n) => !out.get(n))
    for (const kit of ['barbell', 'dumbbell', 'machine']) {
      const left = missing.filter((n) => !out.get(n))
      if (left.length === 0) break
      const tries = match(left.map((n) => `${kit} ${n}`))
      for (const n of left) {
        const id = tries.get(`${kit} ${n}`)
        if (id) out.set(n, id)
      }
    }
    return out
  }
}
