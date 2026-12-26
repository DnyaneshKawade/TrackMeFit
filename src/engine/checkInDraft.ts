// The weekly check-in reply, drafted for the coach (spec T-293). Writing
// replies from scratch is the biggest weekly job of an online coach. This
// reads the client's week as the weekly coach does (src/engine/coach.ts),
// adds one calorie or protein step when the numbers call for it, and writes
// a short, warm reply: one win, one change with its reason, one habit.
// The coach reads it, changes anything, and sends. Pure, no I/O.

import { weeklyRate, type ClientSummary } from './attention'
import { coachWeek, type CoachKind, type WeekScores } from './coach'
import type { EvidenceId } from './evidence'
import type { TargetValues } from '../targets/types'

export interface DraftInput {
  client: ClientSummary
  /** This week's check-in answers first, then older weeks, newest first. */
  checks: WeekScores[]
  /** The diet target in force, or null. */
  target: TargetValues | null
  /** Latest weight, for the protein step. */
  latestKg: number | null
}

export interface TargetStep {
  values: TargetValues
  /** What changes, in one line, e.g. "Calories 1,800 → 1,700". */
  line: string
  why: string
  evidence: EvidenceId
}

export interface CheckInDraft {
  text: string
  kind: CoachKind
  /** A target change the coach can apply with the reply. Null when the
   * numbers say to keep the targets as they are. */
  step: TargetStep | null
  /** The main reason behind the reply, for the coach. */
  why: string
  evidence: EvidenceId
}

/** Weight moving less than this share a week counts as flat. */
export const FLAT = 0.0025
/** Calories within this share of target count as on target. */
export const ON_TARGET = 0.1
export const PROTEIN_PER_KG = 1.6

const round = (n: number, step: number) => Math.round(n / step) * step
const fmt = (n: number) => n.toLocaleString('en-IN')
const pct = (share: number) => `${Math.round(Math.abs(share) * 1000) / 10}%`

/** Calories followed closely enough that the weight trend can be trusted. */
function onTarget(c: ClientSummary): boolean {
  if (c.foodDays < 5 || c.avgKcal === null || !c.targetKcal) return false
  return Math.abs(c.avgKcal - c.targetKcal) / c.targetKcal <= ON_TARGET
}

/** New targets with calories moved by `delta`; protein stays, carbs and fat
 * share the change (carbs two thirds, fat one third). */
function moveCalories(t: TargetValues, delta: number): TargetValues {
  const carbG = Math.max(0, round(t.carbG + (delta * 2) / 3 / 4, 5))
  const fatG = Math.max(0, round(t.fatG + delta / 3 / 9, 1))
  return { ...t, kcal: t.kcal + delta, carbG, fatG }
}

/** The calorie step the weight trend asks for, if any. Only when the client
 * followed the plan; otherwise the trend says nothing about the calories. */
export function calorieStep(c: ClientSummary, t: TargetValues): TargetStep | null {
  const rate = weeklyRate(c.weighIns)
  if (rate === null || !onTarget(c)) return null
  const step = Math.min(200, Math.max(100, round(t.kcal * 0.05, 50)))
  let delta = 0
  let why = ''
  if ((c.goal === 'lose' || c.goal === 'recomp') && rate > -FLAT) {
    delta = -step
    why = `Weight is flat. Calories were on target on ${c.foodDays} of 7 days.`
  } else if (c.goal === 'gain' && rate < FLAT / 2.5) {
    delta = step
    why = `Weight is not going up. Calories were on target on ${c.foodDays} of 7 days.`
  } else if (c.goal === 'gain' && rate > 0.005) {
    delta = -100
    why = `Weight went up ${pct(rate)} this week. Above 0.5% a week adds more fat than muscle.`
  } else if (c.goal === 'maintain' && Math.abs(rate) > 0.005) {
    delta = rate > 0 ? -100 : 100
    why = `Weight moved ${pct(rate)} this week. The goal is to stay the same.`
  }
  if (!delta) return null
  const values = moveCalories(t, delta)
  return { values, line: `Calories ${fmt(t.kcal)} → ${fmt(values.kcal)}`, why, evidence: 'calorie-step' }
}

/** Protein up to 1.6 g per kg when it is set lower, keeping calories the
 * same by taking the difference from carbs. */
export function proteinStep(c: ClientSummary, t: TargetValues, kg: number | null): TargetStep | null {
  if (!kg || c.goal === 'maintain' || c.goal === null) return null
  const want = round(kg * PROTEIN_PER_KG, 5)
  if (t.proteinG >= want - 5) return null
  const diff = want - t.proteinG
  const values = { ...t, proteinG: want, carbG: Math.max(0, round(t.carbG - diff, 5)) }
  return {
    values,
    line: `Protein ${t.proteinG} g → ${want} g, carbs ${t.carbG} g → ${values.carbG} g`,
    why: `Protein is set at ${Math.round((t.proteinG / kg) * 10) / 10} g per kg. About ${PROTEIN_PER_KG} g per kg protects muscle.`,
    evidence: 'protein',
  }
}

const praise = (c: ClientSummary, rate: number | null): string => {
  if ((c.goal === 'lose' || c.goal === 'recomp') && rate !== null && rate < -FLAT && rate >= -0.01) return 'your weight is going down at a healthy pace'
  if (c.goal === 'gain' && rate !== null && rate > FLAT / 2.5 && rate <= 0.005) return 'your weight is going up at a good pace'
  if (c.foodDays >= 6) return `you logged food on ${c.foodDays} of 7 days`
  if (c.trainingDays && c.workouts >= c.trainingDays) return `you did all ${c.workouts} workouts`
  if (c.workouts >= 2) return `you trained ${c.workouts} times`
  return 'you sent your check-in'
}

/** The drafted reply for this week's check-in. Null without a check-in. */
export function draftCheckIn(i: DraftInput): CheckInDraft | null {
  const c = i.client
  const rate = weeklyRate(c.weighIns)
  const advice = coachWeek({
    checks: i.checks,
    goal: c.goal,
    ratePerWeek: rate,
    foodDays: c.foodDays,
    workouts: c.workouts,
    plannedDays: c.trainingDays,
  })
  if (!advice) return null
  const first = c.name.split(' ')[0] || c.name

  let step: TargetStep | null = null
  let change: string
  let why = advice.reason
  let evidence = advice.evidence
  if (advice.kind === 'slow-down' && i.target) {
    const values = moveCalories(i.target, 150)
    step = { values, line: `Calories ${fmt(i.target.kcal)} → ${fmt(values.kcal)}`, why: `Lost ${pct(rate ?? 0)} this week. Over 1% a week costs muscle.`, evidence: 'loss-pace' }
    change = `You are losing fast, so I added 150 calories a day. Slow and steady keeps your muscle.`
    why = step.why
  } else if (advice.kind !== 'keep-going') {
    change = advice.reason.replace('The Food tab has your weekly calorie check.', '').trim()
  } else {
    step = i.target ? calorieStep(c, i.target) ?? proteinStep(c, i.target, i.latestKg) : null
    if (step?.evidence === 'calorie-step' && step.values.kcal < i.target!.kcal)
      change = `Your weight has been steady for a while. So from now, eat ${fmt(step.values.kcal)} calories a day.`
    else if (step?.evidence === 'calorie-step') change = `From now, eat ${fmt(step.values.kcal)} calories a day. Small steps keep it on track.`
    else if (step) change = `From now, aim for ${step.values.proteinG} g of protein a day. It protects your muscle.`
    else change = 'Your week looks good. We keep everything the same.'
    if (step) {
      why = step.why
      evidence = step.evidence
    }
  }

  const text = [`Hi ${first}, well done: ${praise(c, rate)}.`, change, `Habit for this week: ${advice.habit}`, 'Reply here if anything feels hard.']
    .filter(Boolean)
    .join('\n\n')
  return { text, kind: advice.kind, step, why, evidence }
}
