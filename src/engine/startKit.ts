// A new client's starting plan, ready for the coach (spec T-295). Onboarding
// a client by hand takes a coach 1 to 2 hours. The client's sign-up answers
// already hold what the engines need, so the app proposes starting targets
// (the same safe rules people get for themselves) and a workout plan that
// fits their days, place and experience. Health answers that need a
// doctor's OK first are named, and the coach must confirm that OK.
// Pure, no I/O.

import { buildPlan } from '../profile/goal'
import { ageOn, healthNotes, type ProfileInfo } from '../profile/types'
import { suggestPlan } from '../training/starterPlan'
import type { Plan } from '../training/types'
import type { Macros } from './diet'

export interface StartKit {
  targets: Macros | null
  targetReasons: string[]
  plan: Plan | null
  planReasons: string[]
  /** The client's health notes, for the coach to read. */
  health: string[]
  /** Answers where the coach should have a doctor's OK before starting. */
  doctorFirst: string[]
}

/** Health answers that need a doctor's OK before a plan starts, following
 * pre-exercise screening (PAR-Q+, ACSM). */
const DOCTOR_FIRST: Record<string, string> = {
  heart: 'heart or blood pressure',
  diabetes: 'diabetes',
  kidney: 'kidney disease',
  pregnant: 'pregnancy or breastfeeding',
  eatingDisorder: 'an eating disorder',
  glp1: 'weight-loss medicine',
}

/** What is missing from the sign-up answers to make a kit, or an empty list. */
export function missingAnswers(p: ProfileInfo): string[] {
  const out: string[] = []
  if (!p.sex) out.push('sex')
  if (!p.birthDate) out.push('birth date')
  if (!p.heightCm) out.push('height')
  if (!p.activity) out.push('daily activity')
  if (!p.trainingDays) out.push('training days')
  if (!p.goal) out.push('goal')
  return out
}

export function startKit(p: ProfileInfo, weightKg: number | null, today: string): StartKit | null {
  if (!weightKg || missingAnswers(p).length) return null
  const targetPlan = buildPlan(p, weightKg, today)
  const starter = suggestPlan({
    days: p.trainingDays!,
    experience: p.experience ?? 'beginner',
    where: p.equipment ?? 'gym',
    age: ageOn(p.birthDate!, today),
  })
  return {
    targets: targetPlan.suggested,
    targetReasons: targetPlan.reasons,
    plan: starter.plan,
    planReasons: starter.reasons,
    health: healthNotes(p.medical, p.sex),
    doctorFirst: Object.keys(DOCTOR_FIRST)
      .filter((k) => p.medical[k])
      .map((k) => DOCTOR_FIRST[k]),
  }
}
