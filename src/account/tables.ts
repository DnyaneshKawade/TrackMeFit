// Your data as tables for a spreadsheet (spec T-045b): food log, workouts,
// and weight with body size. Built from the same "Download my data" answer,
// so nothing extra is read. Pure, so tests can check each column.

type Row = Record<string, unknown>
type Data = Record<string, unknown>

const list = (data: Data, key: string): Row[] => (Array.isArray(data[key]) ? (data[key] as Row[]) : [])

/** One cell: quoted when it holds a comma, quote or line break. */
export function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(header: string[], rows: unknown[][]): string {
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

const byDate = (key: string) => (a: Row, b: Row) => String(a[key]).localeCompare(String(b[key]))

export function foodTable(data: Data): string {
  const rows = [...list(data, 'food_logs')].sort((a, b) => byDate('logged_on')(a, b) || byDate('created_at')(a, b))
  return toCsv(
    ['date', 'meal', 'food', 'grams', 'calories', 'protein_g', 'carbs_g', 'fat_g'],
    rows.map((r) => [r.logged_on, r.meal, r.food_name, r.grams, r.kcal, r.protein_g, r.carb_g, r.fat_g]),
  )
}

/** One row per set, with the workout's date. `nameOf` turns an exercise id into its name. */
export function workoutTable(data: Data, nameOf: (exerciseId: string) => string): string {
  const sessions = new Map(list(data, 'workout_sessions').map((s) => [String(s.id), s]))
  const rows = list(data, 'set_logs')
    .map((x) => ({ x, on: String(sessions.get(String(x.session_id))?.performed_on ?? '') }))
    .sort((a, b) => a.on.localeCompare(b.on) || String(a.x.session_id).localeCompare(String(b.x.session_id)) || Number(a.x.set_index) - Number(b.x.set_index))
  return toCsv(
    ['date', 'exercise', 'set', 'weight_kg', 'reps', 'reps_left'],
    rows.map(({ x, on }) => [on, nameOf(String(x.exercise_id)), Number(x.set_index) + 1, x.weight_kg, x.reps, x.rir]),
  )
}

const BODY = ['waist_cm', 'hip_cm', 'chest_cm', 'arm_cm', 'thigh_cm'] as const

/** Weight and body size by day; a day with only one of them leaves the rest empty. */
export function bodyTable(data: Data): string {
  const days = new Map<string, Row>()
  for (const w of list(data, 'weigh_ins')) days.set(String(w.measured_on), { weight_kg: w.weight_kg })
  for (const m of list(data, 'measurements')) {
    const day = String(m.measured_on)
    days.set(day, { ...days.get(day), ...Object.fromEntries(BODY.map((k) => [k, m[k]])) })
  }
  const sorted = [...days].sort(([a], [b]) => a.localeCompare(b))
  return toCsv(['date', 'weight_kg', ...BODY], sorted.map(([day, r]) => [day, r.weight_kg, ...BODY.map((k) => r[k])]))
}
