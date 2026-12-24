// The months plan (spec T-232): the goal split into simple phases, as a good
// coach plans it. "Lose 12 weeks, break 2 weeks, hold 4 weeks." Losing in
// blocks with breaks at the calories you burn is easier to keep up, and a
// hold at the end helps keep the weight off. The person moves to the next
// phase with one tap; nothing changes by itself. Pure, no I/O.

import type { EvidenceId } from './evidence'

export type PhaseKind = 'lose' | 'break' | 'hold' | 'build'

export interface Phase {
  kind: PhaseKind
  weeks: number
}

export type PlanGoal = 'lose' | 'maintain' | 'gain' | 'recomp'

/** Longest losing block before a break. */
export const LOSE_WEEKS = 12
export const BREAK_WEEKS = 2
export const HOLD_WEEKS = 4
export const BUILD_WEEKS = 16
/** A steady loss a week, as a share of body weight, used to size the plan. */
export const PLAN_LOSS = 0.006
/** At most this many losing blocks are planned ahead. */
const MAX_BLOCKS = 4

export const PHASE_NAME: Record<PhaseKind, string> = {
  lose: 'Lose fat',
  break: 'Diet break',
  hold: 'Hold your weight',
  build: 'Build muscle',
}

export const PHASE_DOES: Record<PhaseKind, string> = {
  lose: 'Eat a little under what you burn.',
  break: 'Eat about what you burn. Keep training.',
  hold: 'Eat about what you burn. Keep your new weight.',
  build: 'Eat a little over what you burn. Train hard.',
}

/** The plan for a goal. Weight and goal weight size the losing part. */
export function phasePlan(goal: PlanGoal, weightKg: number | null, goalKg: number | null): Phase[] {
  if (goal === 'gain') return [{ kind: 'build', weeks: BUILD_WEEKS }, { kind: 'hold', weeks: HOLD_WEEKS }]
  if (goal !== 'lose') return [{ kind: 'hold', weeks: HOLD_WEEKS }]
  let weeks = LOSE_WEEKS
  if (weightKg && goalKg && goalKg < weightKg) {
    // Each week loses PLAN_LOSS of the weight at that time.
    weeks = Math.ceil(Math.log(goalKg / weightKg) / Math.log(1 - PLAN_LOSS))
  }
  const out: Phase[] = []
  for (let left = Math.min(weeks, LOSE_WEEKS * MAX_BLOCKS); left > 0; left -= LOSE_WEEKS) {
    if (out.length) out.push({ kind: 'break', weeks: BREAK_WEEKS })
    out.push({ kind: 'lose', weeks: Math.min(left, LOSE_WEEKS) })
  }
  out.push({ kind: 'hold', weeks: HOLD_WEEKS })
  return out
}

export interface PhaseNow {
  index: number
  phase: Phase
  /** Week of this phase, from 1. */
  week: number
  weeksLeft: number
  next: Phase | null
  /** Set when this phase is done and the next one is due. */
  moveOn: { title: string; reason: string; evidence: EvidenceId } | null
}

const DAY_MS = 86_400_000
const plural = (n: number) => `${n} ${n === 1 ? 'week' : 'weeks'}`

const MOVE: Record<PhaseKind, { reason: string; evidence: EvidenceId }> = {
  lose: { reason: 'Back to losing, after a rest at the calories you burn.', evidence: 'diet-break' },
  break: { reason: 'You have lost for a while. A short break eases hunger and keeps you going.', evidence: 'diet-break' },
  hold: { reason: 'Keeping your new weight for a while helps you keep it off.', evidence: 'hold' },
  build: { reason: 'Time for another block of slow gaining.', evidence: 'build' },
}

/** Where the person is, from the phase they are in and when it began. */
export function phaseNow(plan: Phase[], index: number, startedOn: string, today: string): PhaseNow {
  const i = Math.min(Math.max(index, 0), plan.length - 1)
  const phase = plan[i]
  const days = Math.max(0, Math.floor((Date.parse(today) - Date.parse(startedOn)) / DAY_MS))
  const week = Math.floor(days / 7) + 1
  const weeksLeft = Math.max(0, phase.weeks - (week - 1))
  const next = plan[i + 1] ?? null
  const done = weeksLeft === 0
  const moveOn = done && next ? { title: `Time for: ${PHASE_NAME[next.kind]}, ${plural(next.weeks)}`, ...MOVE[next.kind] } : null
  return { index: i, phase, week: Math.min(week, phase.weeks), weeksLeft, next, moveOn }
}

/** "Lose fat 12 weeks, then Diet break 2 weeks, then Hold your weight 4 weeks." */
export function planLine(plan: Phase[]): string {
  return plan.map((p) => `${PHASE_NAME[p.kind]} ${plural(p.weeks)}`).join(', then ') + '.'
}
