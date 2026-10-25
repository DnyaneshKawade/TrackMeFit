// Water (spec T-144): glasses a day against a simple goal. Pure, with a reason.

/** One glass is about this many ml. */
export const GLASS_ML = 250
/** 8 glasses is about 2 litres, a simple goal for most adults. */
export const DEFAULT_GOAL = 8
export const MIN_GOAL = 4
export const MAX_GOAL = 16
/** The most glasses a day can hold, to catch extra taps. */
export const MAX_GLASSES = 30

export interface WaterDay {
  glasses: number
  goal: number
  /** A kidney or heart condition: the doctor's limit comes first. */
  limitFluids: boolean
}

export interface WaterLine {
  line: string
  reason: string
  done: boolean
}

const glassesText = (n: number) => `${n} ${n === 1 ? 'glass' : 'glasses'}`

export function waterLine(d: WaterDay): WaterLine {
  if (d.limitFluids)
    return { line: `${glassesText(d.glasses)} today.`, reason: 'You told us about a kidney or heart condition. Ask your doctor how much water is right for you.', done: false }
  const litres = ((d.goal * GLASS_ML) / 1000).toLocaleString('en-IN', { maximumFractionDigits: 1 })
  const reason = `${glassesText(d.goal)} is about ${litres} litres. Drink a little more on hot days and when you train.`
  if (d.glasses >= d.goal) return { line: `${d.glasses} of ${d.goal} glasses. Well done.`, reason, done: true }
  return { line: `${d.glasses} of ${d.goal} glasses.`, reason, done: false }
}

/** Keeps a count or goal inside its limits. */
export const clampGlasses = (n: number) => Math.max(0, Math.min(MAX_GLASSES, Math.round(n)))
export const clampGoal = (n: number) => Math.max(MIN_GOAL, Math.min(MAX_GOAL, Math.round(n)))
