// Bring in workouts from Strong, Hevy or FitNotes (spec T-045). Pure: the
// file's text goes in, workouts ready to save come out, with plain words for
// anything left out. Exercise names are matched to our library; the rest
// become the person's own exercises, with a guessed muscle they can change.

import type { Muscle } from '../engine/training'
import type { CardioExercise } from './cardio'
import type { Equipment, Exercise, NewExercise } from './exercises'
import type { ImportedWorkout, NewSet, SetTag } from './types'

export type { ImportedWorkout }

export type ImportApp = 'strong' | 'hevy' | 'fitnotes'
export const APP_NAMES: Record<ImportApp, string> = { strong: 'Strong', hevy: 'Hevy', fitnotes: 'FitNotes' }

/** One set as the other app wrote it, in kg and km. */
export interface RawSet {
  exercise: string
  /** FitNotes' own muscle group, a hint for new exercises. */
  category?: string
  weightKg: number
  reps: number
  rir: number | null
  tag?: SetTag
  seconds?: number
  distanceKm?: number
  note?: string
}

export interface RawWorkout {
  date: string
  name: string
  note?: string
  sets: RawSet[]
}

export interface ReadResult {
  app: ImportApp
  workouts: RawWorkout[]
  /** Rows that couldn't be read, such as a missing date. */
  badRows: number
}

const LB = 0.45359237
const MILE = 1.609344

// CSV --------------------------------------------------------------------------

/** Rows of a CSV file. Commas, semicolons or tabs; quoted fields may hold the delimiter, quotes and new lines. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '')
  const firstLine = src.slice(0, src.search(/\r?\n|$/))
  const delim = [',', ';', '\t'].reduce((best, d) => (firstLine.split(d).length > firstLine.split(best).length ? d : best), ',')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        field += '"'
        i++
      } else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === delim) {
      row.push(field)
      field = ''
    }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += c
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((f) => f.trim()))
}

// Reading each app's file ------------------------------------------------------

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** "2023-01-05 18:30:00", "2023-01-05T18:30" or "5 Jan 2023, 18:30" → "2023-01-05". */
export function readDate(s: string): string | null {
  const iso = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s)
  const words = /(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\.?,?\s+(\d{4})/.exec(s)
  const [y, m, d] = iso ? [iso[1], iso[2], iso[3]] : words ? [words[3], String(MONTHS.indexOf(words[2].toLowerCase()) + 1), words[1]] : []
  if (!y || !m || !d || m === '0') return null
  const out = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  return Number.isNaN(Date.parse(out)) ? null : out
}

/** "1:02:03", "02:03" or "93" → seconds. */
const readTime = (s: string): number | undefined => {
  if (!s.trim()) return undefined
  const parts = s.trim().split(':').map(Number)
  if (parts.some(Number.isNaN)) return undefined
  return parts.reduce((t, p) => t * 60 + p, 0) || undefined
}

const num = (s: string | undefined) => {
  const n = Number((s ?? '').trim().replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

/** RPE 10 is no reps left; RPE 6 to 10 maps to 4 to 0 reps left. */
const rirFromRpe = (s: string | undefined): number | null => {
  const rpe = num(s)
  return rpe >= 6 && rpe <= 10 ? Math.round(10 - rpe) : null
}

const keyOf = (h: string) => h.trim().toLowerCase()

/** Which app wrote the file, from its first row. */
export function detectApp(header: string[]): ImportApp | null {
  const h = new Set(header.map(keyOf))
  if (h.has('exercise_title') && h.has('start_time')) return 'hevy'
  if (h.has('exercise name') && h.has('set order')) return 'strong'
  if (h.has('exercise') && h.has('date') && [...h].some((k) => k.startsWith('weight'))) return 'fitnotes'
  return null
}

/**
 * Reads an export file. `strongUnit` is the unit Strong was set to, since
 * Strong's file doesn't say; Hevy and FitNotes name it in the header.
 */
export function readExport(text: string, strongUnit: 'kg' | 'lb' = 'kg'): ReadResult | null {
  const [header, ...rows] = parseCsv(text)
  if (!header) return null
  const app = detectApp(header)
  if (!app) return null
  const col = new Map(header.map((h, i) => [keyOf(h), i]))
  const get = (r: string[], ...names: string[]) => {
    for (const n of names) {
      const i = col.get(n)
      if (i !== undefined && r[i] !== undefined) return r[i].trim()
    }
    return ''
  }
  const has = (n: string) => col.has(n)
  const byKey = new Map<string, RawWorkout>()
  let badRows = 0

  for (const r of rows) {
    let date: string | null
    let key: string
    let name: string
    let set: RawSet | null
    if (app === 'hevy') {
      const start = get(r, 'start_time')
      date = readDate(start)
      name = get(r, 'title') || 'Workout'
      key = `${start}|${name}`
      const type = get(r, 'set_type').toLowerCase()
      set = {
        exercise: get(r, 'exercise_title'),
        weightKg: has('weight_kg') ? num(get(r, 'weight_kg')) : num(get(r, 'weight_lbs')) * LB,
        reps: num(get(r, 'reps')),
        rir: rirFromRpe(get(r, 'rpe')),
        tag: type === 'warmup' ? 'warmup' : type === 'dropset' ? 'drop' : type === 'failure' ? 'failure' : undefined,
        seconds: num(get(r, 'duration_seconds')) || undefined,
        distanceKm: (has('distance_km') ? num(get(r, 'distance_km')) : num(get(r, 'distance_miles')) * MILE) || undefined,
        note: get(r, 'exercise_notes') || undefined,
      }
      if (!byKey.has(key) && date) byKey.set(key, { date, name, note: get(r, 'description') || undefined, sets: [] })
    } else if (app === 'strong') {
      const when = get(r, 'date')
      date = readDate(when)
      name = get(r, 'workout name') || 'Workout'
      key = `${when}|${name}`
      const order = get(r, 'set order').toUpperCase()
      // Newer files add rows for rest timers and notes; only sets count.
      set = /^(\d+|W|D|F)$/.test(order)
        ? {
            exercise: get(r, 'exercise name'),
            weightKg: num(get(r, 'weight')) * (strongUnit === 'lb' ? LB : 1),
            reps: num(get(r, 'reps')),
            rir: rirFromRpe(get(r, 'rpe')),
            tag: order === 'W' ? 'warmup' : order === 'D' ? 'drop' : order === 'F' ? 'failure' : undefined,
            seconds: num(get(r, 'seconds')) || undefined,
            distanceKm: num(get(r, 'distance')) * (strongUnit === 'lb' ? MILE : 1) || undefined,
            note: get(r, 'notes') || undefined,
          }
        : null
      if (!byKey.has(key) && date) byKey.set(key, { date, name, note: get(r, 'workout notes') || undefined, sets: [] })
    } else {
      date = readDate(get(r, 'date'))
      name = 'Workout'
      key = date ?? ''
      const weightCol = header.map(keyOf).find((h) => h.startsWith('weight')) ?? 'weight'
      const unit = get(r, 'distance unit').toLowerCase()
      const distance = num(get(r, 'distance'))
      set = {
        exercise: get(r, 'exercise'),
        category: get(r, 'category') || undefined,
        weightKg: num(get(r, weightCol)) * (/lb/.test(weightCol) ? LB : 1),
        reps: num(get(r, 'reps')),
        rir: null,
        seconds: readTime(get(r, 'time')),
        distanceKm: (unit.startsWith('mi') ? distance * MILE : unit === 'm' ? distance / 1000 : distance) || undefined,
        note: get(r, 'comment') || undefined,
      }
      if (!byKey.has(key) && date) byKey.set(key, { date, name, sets: [] })
    }
    if (!date) {
      badRows++
      continue
    }
    if (set && set.exercise) byKey.get(key)!.sets.push({ ...set, weightKg: Math.round(set.weightKg * 100) / 100 })
  }
  const workouts = [...byKey.values()].filter((w) => w.sets.length).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  return { app, workouts, badRows }
}

// Matching exercise names ------------------------------------------------------

const EQUIPMENT_WORDS: [RegExp, Equipment][] = [
  [/\bsmith\b/, 'smith'],
  [/\b(barbell|bb|ez bar|trap bar|olympic)\b/, 'barbell'],
  [/\b(dumbbells?|db)\b/, 'dumbbell'],
  [/\b(cable|rope)\b/, 'cable'],
  [/\b(kettlebells?|kb)\b/, 'kettlebell'],
  [/\b(machine|lever|plate loaded|hammer strength)\b/, 'machine'],
  [/\b(bodyweight|body weight|weighted|assisted)\b/, 'bodyweight'],
]
const SAME_WORDS: Record<string, string> = { db: 'dumbbell', dumbbells: 'dumbbell', bb: 'barbell', kb: 'kettlebell', pushup: 'push up', pullup: 'pull up', chinup: 'chin up', situp: 'sit up' }
const FILLER = new Set(['flat', 'standing', 'the', 'with', 'and', 'on', 'a'])

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .flatMap((w) => (SAME_WORDS[w] ?? w).split(' '))
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
    .filter((w) => w && !FILLER.has(w))

const equipmentOf = (s: string): Equipment | null => {
  const t = words(s).join(' ')
  return EQUIPMENT_WORDS.find(([re]) => re.test(t))?.[1] ?? null
}
const EQUIP_WORD = new Set(['barbell', 'dumbbell', 'cable', 'kettlebell', 'machine', 'smith', 'bodyweight', 'rope', 'lever', 'weighted'])
const fullKey = (s: string) => [...new Set(words(s))].sort().join(' ')
const bareKey = (s: string) => [...new Set(words(s).filter((w) => !EQUIP_WORD.has(w)))].sort().join(' ')

/** Finds our exercise for each name, or null. Same words in any order match; equipment must agree. */
export function matchExercises(names: string[], library: Iterable<Exercise>, cardio: CardioExercise[]): Map<string, string | null> {
  const full = new Map<string, string>()
  const bare = new Map<string, { id: string; equipment: Equipment }[]>()
  for (const e of library) {
    if (e.hidden) continue
    for (const n of [e.name, ...e.aliases]) {
      if (!full.has(fullKey(n))) full.set(fullKey(n), e.id)
      const b = bareKey(n)
      bare.set(b, [...(bare.get(b) ?? []), { id: e.id, equipment: e.equipment }])
    }
  }
  for (const c of cardio) if (!full.has(fullKey(c.name))) full.set(fullKey(c.name), c.id)
  const out = new Map<string, string | null>()
  for (const name of new Set(names)) {
    const exact = full.get(fullKey(name))
    if (exact) {
      out.set(name, exact)
      continue
    }
    const kit = equipmentOf(name)
    const options = bare.get(bareKey(name)) ?? []
    const same = kit ? options.filter((o) => o.equipment === kit) : options
    const ids = [...new Set(same.map((o) => o.id))]
    out.set(name, ids.length === 1 ? ids[0] : null)
  }
  return out
}

// New exercises ------------------------------------------------------------------

const MUSCLE_WORDS: [RegExp, Muscle][] = [
  [/leg curl|hamstring|nordic|romanian|rdl|good morning|stiff leg/, 'hamstrings'],
  [/curl/, 'biceps'],
  [/tricep|pushdown|push down|skull|close grip bench|dip/, 'triceps'],
  [/rear delt|face pull|reverse fly|reverse pec/, 'rearDelts'],
  [/front raise/, 'frontDelts'],
  [/lateral|side raise|shoulder press|overhead press|military|ohp|arnold|upright row/, 'sideDelts'],
  [/bench|chest|fly|flye|pec|push up|crossover/, 'chest'],
  [/row|pulldown|pull down|pull up|chin up|\blat\b|deadlift|pullover|back extension/, 'back'],
  [/hip thrust|glute|kickback|abduct|bridge/, 'glutes'],
  [/adduct/, 'adductors'],
  [/squat|leg press|lunge|leg extension|quad|step up/, 'quads'],
  [/calf|calve/, 'calves'],
  [/crunch|plank|sit up|\babs?\b|leg raise|ab wheel|core|oblique/, 'abs'],
  [/shrug|trap/, 'traps'],
  [/wrist|forearm|grip/, 'forearms'],
  [/neck/, 'neck'],
]
const CATEGORY_MUSCLE: Record<string, Muscle> = { chest: 'chest', back: 'back', legs: 'quads', shoulders: 'sideDelts', biceps: 'biceps', triceps: 'triceps', abs: 'abs', arms: 'biceps' }
const ONE_JOINT = /curl|raise|fly|flye|extension|kickback|pushdown|push down|crunch|shrug|calf|pec deck|lateral|abduct|adduct|pullover/

/** An own exercise for a name we don't know, with a guessed muscle. */
export function guessExercise(name: string, category?: string): NewExercise & { guessed: boolean } {
  const t = words(name).join(' ')
  const byName = MUSCLE_WORDS.find(([re]) => re.test(t))?.[1]
  const primary = byName ?? CATEGORY_MUSCLE[(category ?? '').toLowerCase()] ?? 'chest'
  return { name: name.trim().slice(0, 80), primary, equipment: equipmentOf(name) ?? 'machine', isolation: ONE_JOINT.test(t), guessed: !byName && !category }
}

// Ready to save ------------------------------------------------------------------

const MAX_WEIGHT_KG = 600
const MAX_REPS = 100
const MAX_SECONDS = 6 * 60 * 60
const MAX_KM = 100

/**
 * Turns read workouts into ones to save. `ids` maps each exercise name to its
 * id (ours or a new own one). Days in `taken` already have a workout here, so
 * they are left out: bringing the same file in twice adds nothing.
 */
export function workoutsToSave(read: ReadResult, ids: Map<string, string>, taken: Set<string>): { workouts: ImportedWorkout[]; skippedDays: number; skippedSets: number } {
  const workouts: ImportedWorkout[] = []
  const skipped = new Set<string>()
  let skippedSets = 0
  for (const w of read.workouts) {
    if (taken.has(w.date)) {
      skipped.add(w.date)
      continue
    }
    const index = new Map<string, number>()
    const sets: NewSet[] = []
    for (const s of w.sets) {
      const exerciseId = ids.get(s.exercise)
      // Like a set logged here: a timed set has no weight, reps or tag.
      const lifted = s.reps > 0 || s.weightKg > 0
      const seconds = !lifted && s.seconds && s.seconds <= MAX_SECONDS ? Math.round(s.seconds) : undefined
      const distanceKm = seconds && s.distanceKm && s.distanceKm <= MAX_KM ? Math.round(s.distanceKm * 100) / 100 : undefined
      const ok = exerciseId && s.weightKg >= 0 && s.weightKg <= MAX_WEIGHT_KG && s.reps >= 0 && s.reps <= MAX_REPS && (s.reps > 0 || seconds)
      if (!ok) {
        skippedSets++
        continue
      }
      const setIndex = (index.get(exerciseId) ?? 0) + 1
      index.set(exerciseId, setIndex)
      sets.push({
        exerciseId,
        setIndex,
        weightKg: s.weightKg,
        reps: Math.round(s.reps),
        rir: s.rir,
        ...(s.tag && !seconds ? { tag: s.tag } : {}),
        ...(seconds ? { seconds } : {}),
        ...(distanceKm ? { distanceKm } : {}),
        ...(s.note ? { note: s.note.slice(0, 200) } : {}),
      })
    }
    if (!sets.length) continue
    const from = `From ${APP_NAMES[read.app]}`
    const note = [w.name !== 'Workout' ? w.name : '', w.note ?? ''].filter(Boolean).join('. ')
    workouts.push({ performedOn: w.date, note: note ? `${from}: ${note}`.slice(0, 500) : from, sets })
  }
  return { workouts, skippedDays: skipped.size, skippedSets }
}
