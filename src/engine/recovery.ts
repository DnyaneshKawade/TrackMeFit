// Saved soreness answers, old or new, read as today's timing (T-082g).
// Apart from the training engine so the stores load without it.

import type { Recovery } from './training'

/** Answers saved before T-082g: "fresh", "a bit sore", "very sore". */
const OLD_RECOVERY: Record<string, Recovery> = { fresh: 'healedEarly', bitSore: 'onTime', verySore: 'stillSore' }
const RECOVERIES = new Set<string>(['never', 'healedEarly', 'onTime', 'stillSore'])
/** A saved answer, old or new, as today's soreness timing; null when there is none. */
export const toRecovery = (v: string | null | undefined): Recovery | null =>
  v ? (RECOVERIES.has(v) ? (v as Recovery) : (OLD_RECOVERY[v] ?? null)) : null
