import type { SetRule } from '../engine/training'

/** Each set rule in plain words, for the owners' counts (T-178). */
export const RULE_NAMES: Record<SetRule, string> = {
  pain: 'Something hurt: fewer sets',
  weakerTwice: 'Weaker twice: fewer sets',
  weakerOnce: 'Weaker once: sets stay',
  stillSoreTwice: 'Still sore twice: one set less',
  stillSore: 'Still sore: sets stay',
  hard: 'Too hard: sets stay',
  strongerEarly: 'Stronger and healed early: more sets',
  sameOnTime: 'Same strength, healed on time: sets stay',
  noSoreAnswer: 'No soreness answer',
  healing: 'Healed well: one more set',
  keep: 'Muscle set to Keep',
  atTop: 'At the top for this muscle',
}

/** A rule's name, or its key when an older or newer app saved one we don't know. */
export const ruleName = (rule: string) => RULE_NAMES[rule as SetRule] ?? rule
