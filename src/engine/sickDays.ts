// Training after being sick (spec T-046a): rest, an easy workout, carry on,
// a light week now, or a fresh block. Uses the common "neck check": a cold
// only in the head allows easy training; fever, chest, stomach or body aches
// mean rest. Day counts are cautious picks (inferred). Pure, no I/O.

export type SickWhere = 'head' | 'body'

export type SickAction = 'rest' | 'easy' | 'continue' | 'light' | 'restart'

export interface SickInput {
  /** Still feeling sick today. */
  stillSick: boolean
  /** "head": only nose, sneezing or a sore throat. "body": fever, cough, chest, stomach or aches. */
  where: SickWhere
  /** Training days missed because of it. */
  daysMissed: number
  /** This week is already a light week. */
  lightWeek: boolean
}

export interface SickAdvice {
  action: SickAction
  reason: string
}

/** From this many missed days, a light week helps; a body illness needs fewer. */
export const LIGHT_AFTER_DAYS = 7
export const LIGHT_AFTER_BODY_DAYS = 3
/** From this many missed days, start the block again at week 1. */
export const RESTART_AFTER_DAYS = 14

export function sickAdvice(i: SickInput): SickAdvice {
  if (i.stillSick && i.where === 'body') {
    return { action: 'rest', reason: 'Rest for now. Train again after a full day with no fever. Training while this sick can make it worse.' }
  }
  if (i.stillSick) {
    return { action: 'easy', reason: 'A cold only in your head? An easy workout is fine. Do fewer sets and stop early. Rest if you feel worse.' }
  }
  const days = Math.max(0, Math.floor(i.daysMissed))
  if (days >= RESTART_AFTER_DAYS) {
    return { action: 'restart', reason: `You missed ${days} days. Start a new block at week 1. Your weights will start lighter.` }
  }
  const lightFrom = i.where === 'body' ? LIGHT_AFTER_BODY_DAYS : LIGHT_AFTER_DAYS
  if (days >= lightFrom && !i.lightWeek) {
    return { action: 'light', reason: `You missed ${days} days. Take a light week now. It helps your body get back.` }
  }
  if (days >= lightFrom) {
    return { action: 'continue', reason: 'This is a light week already. Carry on with it.' }
  }
  return { action: 'continue', reason: days ? `You missed only ${days} ${days === 1 ? 'day' : 'days'}. Carry on with your plan.` : 'Glad you are well. Carry on with your plan.' }
}
