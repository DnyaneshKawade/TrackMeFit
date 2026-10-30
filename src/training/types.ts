// Workout plans (days of exercises with sets and rep ranges) and logged
// sessions, FitNotes style: every set is saved the moment it is logged.

import { startOf } from '../engine/myo'
import { weightText, type WeightUnit } from '../engine/units'
import type { Muscle, Performance, Priority, SetRule } from '../engine/training'
import type { Feedback } from './progression'
import type { Sync } from '../sync/outbox'

export interface PlanExercise {
  exerciseId: string
  sets: number
  repMin: number
  repMax: number
  /** Done as a superset with the next exercise of the day (T-043b). */
  supersetNext?: boolean
}

export interface PlanDay {
  id?: string
  /** Position in the plan, 0-13. Kept when other days are removed. */
  dayIndex: number
  name: string
  exercises: PlanExercise[]
}

export interface Plan {
  id?: string
  name: string
  days: PlanDay[]
  /** Hard weeks before a deload (default 4). */
  hardWeeks?: number
  /** Local date the current training block started. */
  blockStartedOn?: string
  /** The week the block started at, when a coach starts it later than week 1 (T-107). */
  blockStartWeek?: number
  /** Who last saved the plan and the local date, the person or their coach (T-026d). */
  changedBy?: string
  changedOn?: string
  /** Muscles set to "Grow more" or "Keep"; any other muscle is "Grow" (T-082h). */
  priorities?: Partial<Record<Muscle, Priority>>
}

export interface SetLog {
  id: string
  exerciseId: string
  setIndex: number
  weightKg: number
  reps: number
  /** Reps in reserve, if the person noted it. */
  rir: number | null
  /** Warm-up, drop set, taken to failure (T-043) or myo-reps (T-111). */
  tag?: SetTag
  /** Myo-reps mini-sets; `reps` is then the total, start set included (T-111). */
  miniReps?: number[]
  /** Cardio (T-114): the time and distance; weight and reps are then 0. */
  seconds?: number
  distanceKm?: number
  note?: string
}

export type SetTag = 'warmup' | 'drop' | 'failure' | 'myo'
export const SET_TAGS: { tag: SetTag; label: string; shown: string }[] = [
  { tag: 'warmup', label: 'Warm-up', shown: 'warm-up' },
  { tag: 'drop', label: 'Drop set', shown: 'drop set' },
  { tag: 'failure', label: 'Failure', shown: 'to failure' },
  { tag: 'myo', label: 'Myo-reps', shown: 'myo-reps' },
]

/** Myo-reps (T-111): up to 10 mini-sets of 1 to 30 reps after the start set. */
export const MAX_MINI_SETS = 10
export const MAX_MINI_REPS = 30

/** Mini-set reps typed as "5 4 4" (or with commas). Null when it isn't valid. */
export function parseMiniReps(text: string): number[] | null {
  const parts = text.split(/[\s,+]+/).filter(Boolean)
  if (!parts.length || parts.length > MAX_MINI_SETS) return null
  const reps = parts.map(Number)
  return reps.every((r) => Number.isInteger(r) && r >= 1 && r <= MAX_MINI_REPS) ? reps : null
}
export const MAX_SET_NOTE = 200
export const MAX_WORKOUT_NOTE = 500

/** Sets that count for progress: warm-ups and drop sets are left out. */
/** Myo-reps count by their start set (T-111). */
export const workingSets = (sets: SetLog[]) => sets.filter((s) => s.tag !== 'warmup' && s.tag !== 'drop').map(startOf)

export type NewSet = Omit<SetLog, 'id'>

/** A past workout brought in from another app, ready to save (T-045). */
export interface ImportedWorkout {
  performedOn: string
  note: string
  sets: NewSet[]
}

export interface Session {
  id: string
  performedOn: string
  planDayId: string | null
  name: string
  sets: SetLog[]
  /** Workout notes (T-043). */
  note?: string
  /** A plan day skipped on purpose, with an optional reason (T-110). */
  skipped?: { reason?: string }
}

export const MAX_SKIP_REASON = 100

export interface PastSession {
  performedOn: string
  sets: SetLog[]
}

/** A workout in a date range, for the calendar and exercise list (T-044). */
export interface SessionSummary {
  id: string
  performedOn: string
  name: string
  /** Exercises done, without repeats. */
  exerciseIds: string[]
  /** The plan day it followed, if any; counts towards the block week (T-107). */
  planDayId?: string | null
  /** Skipped on purpose: counts for the block week, not as training (T-110). */
  skipped?: { reason?: string }
}

/** One set decision after a workout, kept to check each rule (T-178). */
export interface RuleEvent {
  muscle: Muscle
  rule: SetRule
  setsBefore: number
  change: number
  /** Stronger, the same or weaker than last time. The next event's value shows how the rule did. */
  performance: Performance
  /** False when the person kept their plan instead. */
  applied: boolean
}

/** Workouts read for records: a year of summaries, 200 workouts of history. */
export const MAX_SUMMARIES = 500
export const MAX_RECORD_SESSIONS = 200

export interface WorkoutStore {
  plans(): Promise<Plan[]>
  savePlan(plan: Plan): Promise<Plan>
  deletePlan(id: string): Promise<void>
  sessionsOn(date: string): Promise<Session[]>
  /** An id made on the phone makes a repeat send save once (T-027). */
  startSession(date: string, day: PlanDay | null, id?: string): Promise<Session>
  /** Skips a plan day on a date, so the plan moves on to the next day (T-110). */
  skipDay(date: string, day: PlanDay, reason?: string): Promise<void>
  addSet(sessionId: string, set: NewSet, id?: string): Promise<SetLog>
  removeSet(id: string): Promise<void>
  /** Deletes a workout with its sets and answers, or takes back a skip (T-123). */
  deleteSession(id: string): Promise<void>
  /** Earlier sessions with this exercise, newest first. */
  history(exerciseId: string, beforeDate: string, limit?: number): Promise<PastSession[]>
  /** Every earlier workout with this exercise, newest first, up to a limit. Needs a connection. */
  exerciseHistory(exerciseId: string, limit?: number): Promise<PastSession[]>
  /** Workouts from one date to another, both included, newest first. */
  summaries(from: string, to: string): Promise<SessionSummary[]>
  /** Workouts done, skipped days left out, for milestone wins (T-148). */
  countWorkouts?(): Promise<number>
  /** Every set of the workouts from one date to another, newest first, in one read (T-122). Needs a connection. */
  sessionsBetween(from: string, to: string): Promise<PastSession[]>
  saveFeedback(sessionId: string, feedback: Feedback[]): Promise<void>
  /** Saves which set rule decided for each muscle after a workout, once (T-178).
   * Needs a connection; a missed save only loses a count. */
  saveRuleEvents?(sessionId: string, events: RuleEvent[]): Promise<void>
  /** Saves the workout notes; empty clears them. */
  saveNote(sessionId: string, note: string): Promise<void>
  /** The latest answers per muscle from sessions on or after a date. */
  feedbackSince(date: string): Promise<Feedback[]>
  /** Starts a new training block (after a deload) from a date. */
  /** Week is the block week on that date; 1 unless a coach starts later (T-107). */
  startBlock(planId: string, date: string, week?: number): Promise<void>
  /** Dates from one day to another that already have a workout or skip (T-045). Needs a connection. */
  workoutDates?(from: string, to: string): Promise<Set<string>>
  /** Saves many past workouts in a few writes; all or none (T-045). Needs a connection. */
  importWorkouts?(workouts: ImportedWorkout[]): Promise<number>
  /** Present when sessions and sets can wait on the phone to sync (T-027). */
  sync?: Sync
}

export const MAX_DAYS = 14

/** Problems that stop a plan being saved, in plain words. */
export function checkPlan(plan: Plan): string[] {
  const problems: string[] = []
  if (!plan.name.trim()) problems.push('Give the plan a name.')
  if (plan.days.length === 0) problems.push('Add at least one day.')
  if (plan.days.length > MAX_DAYS) problems.push(`A plan can have up to ${MAX_DAYS} days.`)
  plan.days.forEach((d, i) => {
    const label = d.name.trim() || `Day ${i + 1}`
    if (!d.name.trim()) problems.push(`Name day ${i + 1}.`)
    if (d.exercises.length === 0) problems.push(`${label}: add at least one exercise.`)
    for (const e of d.exercises) {
      if (!Number.isInteger(e.sets) || e.sets < 1 || e.sets > 10) problems.push(`${label}: sets must be 1 to 10.`)
      if (!Number.isInteger(e.repMin) || !Number.isInteger(e.repMax) || e.repMin < 1 || e.repMax > 50)
        problems.push(`${label}: reps must be 1 to 50.`)
      else if (e.repMin > e.repMax) problems.push(`${label}: the lowest reps can't be above the highest.`)
    }
  })
  return [...new Set(problems)]
}

/** Lowest free day position (0-13) for a new day. */
export function nextDayIndex(days: PlanDay[]): number {
  const used = new Set(days.map((d) => d.dayIndex))
  let i = 0
  while (used.has(i)) i++
  return i
}

/**
 * Copy one day's exercises (T-169). With no target, the copy becomes a new
 * day at the end. A target day keeps its exercises and gets the copies after
 * them, so nothing typed is lost. An unnamed target takes the source's name.
 */
export function copyDay(days: PlanDay[], from: number, to?: number): PlanDay[] {
  const src = days[from]
  if (!src) return days
  const copies = src.exercises.map((e) => ({ ...e }))
  if (to === undefined) {
    if (days.length >= MAX_DAYS) return days
    return [...days, { dayIndex: nextDayIndex(days), name: src.name, exercises: copies }]
  }
  if (to === from || !days[to]) return days
  return days.map((d, i) => (i === to ? { ...d, name: d.name.trim() ? d.name : src.name, exercises: [...d.exercises, ...copies] } : d))
}

export function checkSet(weightKg: number, reps: number, rir: number | null): string | null {
  if (!(weightKg >= 0 && weightKg <= 600)) return 'Weight must be 0 to 600 kg.'
  if (!Number.isInteger(reps) || reps < 0 || reps > 100) return 'Reps must be a whole number from 0 to 100.'
  if (rir !== null && (!Number.isInteger(rir) || rir < 0 || rir > 10)) return 'Reps left must be 0 to 10.'
  return null
}

/** "60 kg × 10, 10, 9" for the sets done at the top weight last time. */
export function describeSets(sets: SetLog[], unit: WeightUnit = 'kg', help = false): string {
  if (!sets.length) return ''
  const groups: { w: number; reps: number[] }[] = []
  for (const s of [...sets].sort((a, b) => a.setIndex - b.setIndex)) {
    const g = groups[groups.length - 1]
    if (g && g.w === s.weightKg) g.reps.push(s.reps)
    else groups.push({ w: s.weightKg, reps: [s.reps] })
  }
  return groups.map((g) => `${weightText(g.w, unit)}${help ? ' help' : ''} × ${g.reps.join(', ')}`).join(' · ')
}

/** Whole days from one YYYY-MM-DD date to a later one. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000)
}
