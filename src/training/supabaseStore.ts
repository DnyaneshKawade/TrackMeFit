// WorkoutStore on the workout tables. Row-level security limits reads to the
// person and their active coach; only the person logs sessions and sets.

import type { SupabaseClient } from '@supabase/supabase-js'
import { localDate } from '../log/types'
import type { Muscle, Priority } from '../engine/training'
import { plainPriorities } from './priority'
import { latestFeedback, type Feedback, type FeedbackRow } from './feedback'
import { MAX_RECORD_SESSIONS, MAX_SUMMARIES, type NewSet, type PastSession, type Plan, type Session, type SessionSummary, type SetLog, type SetTag, type WorkoutStore } from './types'

interface SetRow { id: string; exercise_id: string; set_index: number; weight_kg: number | string; reps: number; rir: number | null; tag?: SetTag | null; mini_reps?: number[] | null; duration_sec?: number | null; distance_km?: number | string | null; note?: string | null }

export const setFromRow = (r: SetRow): SetLog => ({
  id: r.id,
  exerciseId: r.exercise_id,
  setIndex: r.set_index,
  weightKg: Number(r.weight_kg),
  reps: r.reps,
  rir: r.rir,
  ...(r.tag ? { tag: r.tag } : {}),
  ...(r.mini_reps?.length ? { miniReps: r.mini_reps } : {}),
  ...(r.duration_sec ? { seconds: r.duration_sec } : {}),
  ...(r.distance_km != null ? { distanceKm: Number(r.distance_km) } : {}),
  ...(r.note ? { note: r.note } : {}),
})

interface PlanRow {
  id: string
  name: string
  hard_weeks: number
  block_started_on: string
  block_start_week?: number
  muscle_priority?: Partial<Record<Muscle, Priority>> | null
  updated_by?: string | null
  updated_at?: string
  plan_days: { id: string; day_index: number; name: string; plan_exercises: { position: number; exercise_id: string; sets: number; rep_min: number; rep_max: number; superset_next?: boolean }[] }[]
}

export const planFromRow = (r: PlanRow): Plan => ({
  id: r.id,
  name: r.name,
  hardWeeks: r.hard_weeks,
  blockStartedOn: r.block_started_on,
  ...(r.block_start_week && r.block_start_week > 1 ? { blockStartWeek: r.block_start_week } : {}),
  ...(r.muscle_priority && Object.keys(r.muscle_priority).length ? { priorities: r.muscle_priority } : {}),
  ...(r.updated_by ? { changedBy: r.updated_by } : {}),
  ...(r.updated_at ? { changedOn: localDate(new Date(r.updated_at)) } : {}),
  days: [...r.plan_days]
    .sort((a, b) => a.day_index - b.day_index)
    .map((d) => ({
      id: d.id,
      dayIndex: d.day_index,
      name: d.name,
      exercises: [...d.plan_exercises]
        .sort((a, b) => a.position - b.position)
        .map((e) => ({ exerciseId: e.exercise_id, sets: e.sets, repMin: e.rep_min, repMax: e.rep_max, ...(e.superset_next ? { supersetNext: true } : {}) })),
    })),
})

export interface SummaryRow {
  id: string
  performed_on: string
  plan_day_id?: string | null
  skipped?: boolean
  skip_reason?: string | null
  plan_days: { name: string } | null
  set_logs: { exercise_id: string }[]
}

const skippedFrom = (r: { skipped?: boolean; skip_reason?: string | null }) =>
  r.skipped ? { skipped: r.skip_reason ? { reason: r.skip_reason } : {} } : {}

export const summaryFromRow = (r: SummaryRow): SessionSummary => ({
  id: r.id,
  performedOn: r.performed_on,
  name: r.plan_days?.name ?? 'Workout',
  planDayId: r.plan_day_id ?? null,
  exerciseIds: [...new Set(r.set_logs.map((x) => x.exercise_id))],
  ...skippedFrom(r),
})

/** Rows per write or read page when bringing in workouts (T-045). */
const IMPORT_CHUNK = 500

const chunks = <T>(list: T[], size = IMPORT_CHUNK) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size))

export const setRow = (sessionId: string, s: NewSet) => ({ session_id: sessionId, exercise_id: s.exerciseId, set_index: s.setIndex, weight_kg: s.weightKg, reps: s.reps, rir: s.rir, tag: s.tag ?? null, mini_reps: s.miniReps ?? null, duration_sec: s.seconds ?? null, distance_km: s.distanceKm ?? null, is_warmup: s.tag === 'warmup', note: s.note ?? null })

const SET_COLUMNS = 'id, exercise_id, set_index, weight_kg, reps, rir, tag, mini_reps, duration_sec, distance_km, note'

/** With `templates`, the store reads and saves a coach's program templates
 * (T-026g), which never show on their own Training tab. */
export function supabaseWorkoutStore(sb: SupabaseClient, userId: string, { templates = false } = {}): WorkoutStore {
  const check = <T>({ data, error }: { data: T; error: unknown }): T => {
    if (error) throw error
    return data
  }
  const store: WorkoutStore = {
    async plans() {
      const rows = check(
        await sb
          .from('workout_plans')
          .select('id, name, hard_weeks, block_started_on, block_start_week, muscle_priority, updated_by, updated_at, plan_days(id, day_index, name, plan_exercises(position, exercise_id, sets, rep_min, rep_max, superset_next))')
          .eq('user_id', userId)
          .eq('is_active', true)
          .eq('is_template', templates)
          .order('created_at'),
      )
      return (rows as PlanRow[]).map(planFromRow)
    },
    async savePlan(plan) {
      let planId = plan.id
      const hard_weeks = plan.hardWeeks ?? 4
      const muscle_priority = plainPriorities(plan.priorities)
      if (planId) check(await sb.from('workout_plans').update({ name: plan.name.trim(), hard_weeks, muscle_priority }).eq('id', planId))
      else
        planId = (check(await sb.from('workout_plans').insert({ user_id: userId, name: plan.name.trim(), hard_weeks, muscle_priority, is_template: templates }).select('id').single()) as { id: string })
          .id

      const keep = plan.days.filter((d) => d.id).map((d) => d.id!)
      let del = sb.from('plan_days').delete().eq('plan_id', planId)
      if (keep.length) del = del.not('id', 'in', `(${keep.join(',')})`)
      check(await del)

      for (const d of plan.days) {
        let dayId = d.id
        if (dayId) check(await sb.from('plan_days').update({ name: d.name.trim(), day_index: d.dayIndex }).eq('id', dayId))
        else dayId = (check(await sb.from('plan_days').insert({ plan_id: planId, day_index: d.dayIndex, name: d.name.trim() }).select('id').single()) as { id: string }).id
        check(await sb.from('plan_exercises').delete().eq('day_id', dayId))
        check(
          await sb.from('plan_exercises').insert(
            d.exercises.map((e, position) => ({
              day_id: dayId,
              position,
              exercise_id: e.exerciseId,
              sets: e.sets,
              rep_min: e.repMin,
              rep_max: e.repMax,
              // The last exercise has nothing to link to.
              superset_next: !!e.supersetNext && position < d.exercises.length - 1,
            })),
          ),
        )
      }
      return (await this.plans()).find((p) => p.id === planId)!
    },
    async deletePlan(id) {
      // Keep the rows so past sessions still point at their day; just hide the plan.
      check(await sb.from('workout_plans').update({ is_active: false }).eq('id', id))
    },
    async sessionsOn(date) {
      const rows = check(
        await sb
          .from('workout_sessions')
          .select(`id, performed_on, plan_day_id, note, skipped, skip_reason, plan_days(name), set_logs(${SET_COLUMNS})`)
          .eq('user_id', userId)
          .eq('performed_on', date)
          .order('id'),
      ) as unknown as { id: string; performed_on: string; plan_day_id: string | null; note: string | null; skipped: boolean; skip_reason: string | null; plan_days: { name: string } | null; set_logs: SetRow[] }[]
      return rows.map(
        (r): Session => ({
          id: r.id,
          performedOn: r.performed_on,
          planDayId: r.plan_day_id,
          name: r.plan_days?.name ?? 'Workout',
          sets: r.set_logs.map(setFromRow),
          ...(r.note ? { note: r.note } : {}),
          ...skippedFrom(r),
        }),
      )
    },
    async skipDay(date, day, reason) {
      check(await sb.from('workout_sessions').insert({ performed_on: date, plan_day_id: day.id, skipped: true, skip_reason: reason?.trim() || null }))
    },
    async startSession(date, day, id) {
      const session = (sid: string): Session => ({ id: sid, performedOn: date, planDayId: day?.id ?? null, name: day?.name ?? 'Workout', sets: [] })
      const { data, error } = await sb
        .from('workout_sessions')
        .insert({ performed_on: date, plan_day_id: day?.id ?? null, ...(id ? { id } : {}) })
        .select('id')
        .single()
      // Sent before but the answer was lost: it is already saved.
      if (error && id && (error as { code?: string }).code === '23505') return session(id)
      return session((check({ data, error }) as { id: string }).id)
    },
    async addSet(sessionId, s, id) {
      const row = setRow(sessionId, s)
      const { data, error } = await sb
        .from('set_logs')
        .insert({ ...row, ...(id ? { id } : {}) })
        .select(SET_COLUMNS)
        .single()
      if (error && id && (error as { code?: string }).code === '23505') return { ...s, id }
      return setFromRow(check({ data, error }) as SetRow)
    },
    async removeSet(id) {
      check(await sb.from('set_logs').delete().eq('id', id))
    },
    // Sets and muscle answers go with it (on delete cascade).
    async deleteSession(id) {
      check(await sb.from('workout_sessions').delete().eq('id', id))
    },
    async history(exerciseId, beforeDate, limit = 3) {
      const rows = check(
        await sb
          .from('workout_sessions')
          .select(`performed_on, set_logs!inner(${SET_COLUMNS})`)
          .eq('user_id', userId)
          .eq('set_logs.exercise_id', exerciseId)
          .lt('performed_on', beforeDate)
          .order('performed_on', { ascending: false })
          .limit(limit),
      ) as unknown as { performed_on: string; set_logs: SetRow[] }[]
      return rows.map((r): PastSession => ({ performedOn: r.performed_on, sets: r.set_logs.map(setFromRow) }))
    },
    async exerciseHistory(exerciseId, limit = MAX_RECORD_SESSIONS) {
      return store.history(exerciseId, '9999-12-31', limit)
    },
    async countWorkouts() {
      const { count, error } = await sb.from('workout_sessions').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('skipped', false)
      if (error) throw error
      return count ?? 0
    },
    async summaries(from, to) {
      const rows = check(
        await sb
          .from('workout_sessions')
          .select('id, performed_on, plan_day_id, skipped, skip_reason, plan_days(name), set_logs(exercise_id)')
          .eq('user_id', userId)
          .gte('performed_on', from)
          .lte('performed_on', to)
          .order('performed_on', { ascending: false })
          .limit(MAX_SUMMARIES),
      ) as unknown as SummaryRow[]
      return rows.map(summaryFromRow)
    },
    async sessionsBetween(from, to) {
      const rows = check(
        await sb
          .from('workout_sessions')
          .select(`performed_on, set_logs!inner(${SET_COLUMNS})`)
          .eq('user_id', userId)
          .gte('performed_on', from)
          .lte('performed_on', to)
          .order('performed_on', { ascending: false })
          .limit(MAX_SUMMARIES),
      ) as unknown as { performed_on: string; set_logs: SetRow[] }[]
      return rows.map((r): PastSession => ({ performedOn: r.performed_on, sets: r.set_logs.map(setFromRow) }))
    },
    // Pages of dates, not one read per day.
    async workoutDates(from, to) {
      const dates = new Set<string>()
      for (let at = 0; ; at += IMPORT_CHUNK) {
        const rows = check(
          await sb
            .from('workout_sessions')
            .select('performed_on')
            .eq('user_id', userId)
            .gte('performed_on', from)
            .lte('performed_on', to)
            .order('performed_on')
            .range(at, at + IMPORT_CHUNK - 1),
        ) as { performed_on: string }[]
        for (const r of rows) dates.add(r.performed_on)
        if (rows.length < IMPORT_CHUNK) return dates
      }
    },
    // Ids are made here so sets can name their workout without reading back.
    // If any write fails, the workouts saved so far are taken back.
    async importWorkouts(list) {
      const withIds = list.map((w) => ({ id: crypto.randomUUID(), w }))
      const saved: string[] = []
      try {
        for (const part of chunks(withIds)) {
          check(await sb.from('workout_sessions').insert(part.map(({ id, w }) => ({ id, performed_on: w.performedOn, note: w.note || null }))))
          saved.push(...part.map((x) => x.id))
        }
        for (const part of chunks(withIds.flatMap(({ id, w }) => w.sets.map((s) => setRow(id, s))), IMPORT_CHUNK * 2)) check(await sb.from('set_logs').insert(part))
      } catch (err) {
        for (const ids of chunks(saved)) await sb.from('workout_sessions').delete().in('id', ids)
        throw err
      }
      return list.length
    },
    async saveNote(sessionId, note) {
      check(await sb.from('workout_sessions').update({ note: note.trim() || null }).eq('id', sessionId))
    },
    async saveRuleEvents(sessionId, list) {
      if (!list.length) return
      const rows = list.map((e) => ({ session_id: sessionId, muscle: e.muscle, rule: e.rule, sets_before: e.setsBefore, change: e.change, performance: e.performance, applied: e.applied }))
      // One row per muscle per workout; a repeat save changes nothing.
      check(await sb.from('set_rule_events').upsert(rows, { onConflict: 'session_id,muscle', ignoreDuplicates: true }))
    },
    async saveFeedback(sessionId, list) {
      if (!list.length) return
      // Each save sends only its own answers, so the upsert keeps the rest:
      // "how it healed" at the first set, the others after the workout (T-082g).
      const row = (f: Feedback) =>
        f.effort
          ? { session_id: sessionId, muscle: f.muscle, effort: f.effort, pain: f.pain, pump: f.pump ?? null, hurt_exercises: f.hurt ?? [], not_felt_exercises: f.notFelt ?? [] }
          : { session_id: sessionId, muscle: f.muscle, recovery: f.recovery ?? null }
      for (const rows of [list.filter((f) => f.effort), list.filter((f) => !f.effort)].map((l) => l.map(row)))
        if (rows.length) check(await sb.from('muscle_feedback').upsert(rows, { onConflict: 'session_id,muscle' }))
    },
    async feedbackSince(date) {
      const rows = check(
        await sb
          .from('muscle_feedback')
          .select('muscle, recovery, effort, pain, pump, hurt_exercises, not_felt_exercises, created_at, workout_sessions!inner(performed_on, user_id)')
          .eq('workout_sessions.user_id', userId)
          .gte('workout_sessions.performed_on', date)
          .order('created_at'),
      ) as unknown as (Omit<FeedbackRow, 'hurt' | 'notFelt'> & { hurt_exercises: string[] | null; not_felt_exercises?: string[] | null; created_at: string; workout_sessions: { performed_on: string } })[]
      const sorted = [...rows].sort((a, b) => a.workout_sessions.performed_on.localeCompare(b.workout_sessions.performed_on) || a.created_at.localeCompare(b.created_at))
      return latestFeedback(sorted.map((r) => ({ muscle: r.muscle, recovery: r.recovery, effort: r.effort, pain: r.pain, pump: r.pump, hurt: r.hurt_exercises ?? [], notFelt: r.not_felt_exercises ?? [] })))
    },
    async startBlock(planId, date, week = 1) {
      check(await sb.from('workout_plans').update({ block_started_on: date, block_start_week: week }).eq('id', planId))
    },
  }
  return store
}
