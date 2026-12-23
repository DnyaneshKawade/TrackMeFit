// Calorie steps (spec T-067a). Week 1 starts at the app's own burn number,
// then calories go down about 250 kcal a week until the goal level. Pure
// functions, no I/O. Evidence: "Track Me Fit: Diet Engine Plan".

import { KCAL_PER_KG, calorieFloor, trendWeights, type Sex, type WeighIn } from './diet'

/** How much calories go down each week. Coaching practice, not trial-tested. */
export const STEP_KCAL = 250
/** Days on each step before the next one is offered. */
export const STEP_DAYS = 7
/** The goal level is at most this share below the burn without a coach (ADA, NICE). */
export const MAX_CUT_SHARE = 0.25
/** The biggest daily cut, in kcal. */
export const MAX_CUT_KCAL = 750

const round10 = (n: number) => Math.round(n / 10) * 10

export interface StepInput {
  /** The app's own burn number (Mifflin-St Jeor × activity), kcal a day. */
  burn: number
  weightKg: number
  /** Fraction of body weight per week; negative to lose. */
  rate: number
  sex: Sex
  /** The usual day from setup, in kcal; null if skipped. Only a cross-check. */
  usualKcal?: number | null
  hasCoach?: boolean
}

export interface StepPlan {
  /** The burn the steps start from, and the weekly pace they aim for. */
  burn: number
  rate: number
  /** Calories for each week, from week 1 to the goal level. */
  steps: number[]
  goalKcal: number
  /** The planned daily cut was made smaller to stay safe. */
  capped: boolean
  /** The goal level is the lowest we go without a coach. */
  atFloor: boolean
  /** The usual day was already at or below the goal level. */
  startsAtGoal: boolean
  reasons: string[]
}

/** The planned daily cut for a weekly loss pace: weight × 2.75 kcal for
 * Gentle (0.25 %), × 5.5 for Steady, × 8.25 for Faster. */
export function plannedCut(rate: number, weightKg: number): number {
  return (Math.abs(Math.min(0, rate)) * weightKg * KCAL_PER_KG) / 7
}

const fmt = (n: number) => n.toLocaleString('en-IN')

/** Weekly calorie steps for losing weight. A pace of 0 or more gives one
 * step at the burn level. */
export function calorieSteps(i: StepInput): StepPlan {
  const burn = round10(i.burn)
  const wanted = plannedCut(i.rate, i.weightKg)
  const cut = i.hasCoach ? wanted : Math.min(wanted, MAX_CUT_SHARE * burn, MAX_CUT_KCAL)
  const capped = cut < wanted - 5
  const floor = i.hasCoach ? 0 : calorieFloor(i.sex)
  // Never above the burn, even when the burn is under the floor.
  const goalKcal = Math.min(burn, round10(Math.max(burn - cut, floor)))
  const atFloor = !i.hasCoach && burn - cut < floor
  if (goalKcal >= burn) return { burn, rate: i.rate, steps: [burn], goalKcal: burn, capped: false, atFloor: false, startsAtGoal: false, reasons: [] }

  const startsAtGoal = !!i.usualKcal && i.usualKcal <= goalKcal
  const steps: number[] = []
  if (!startsAtGoal) for (let k = burn; k > goalKcal; k -= STEP_KCAL) steps.push(k)
  steps.push(goalKcal)

  const reasons: string[] = []
  if (startsAtGoal) reasons.push(`Your usual day is already low. So you start at your goal of ${fmt(goalKcal)} calories.`)
  else {
    reasons.push(`Week 1 is ${fmt(burn)} calories a day. That is about what you burn.`)
    reasons.push(`Then it goes down ${STEP_KCAL} calories each week, to ${fmt(goalKcal)} calories.`)
    reasons.push('Small steps are easier to follow. You tap OK before each new step.')
  }
  if (capped && !atFloor) reasons.push('We kept the cut small enough to be safe.')
  if (atFloor) reasons.push('Calories don’t go below a safe level without a coach.')
  return { burn, rate: i.rate, steps, goalKcal, capped, atFloor, startsAtGoal, reasons }
}

/** The next step after the current target, or null when there is none yet:
 * too soon, or already at the goal level. */
export function nextStepKcal(currentKcal: number, goalKcal: number, daysOnStep: number): number | null {
  if (daysOnStep < STEP_DAYS || currentKcal <= goalKcal) return null
  return Math.max(goalKcal, currentKcal - STEP_KCAL)
}

/** Days of weight and food it takes to learn the real burn (T-067d). */
export const LEARN_DAYS = 21
/** Days with food logged, out of LEARN_DAYS, to trust the food log. */
export const LEARN_LOGGED_DAYS = 14
/** How far the pace check looks back. */
export const PACE_DAYS = 14
/** The learned burn moves halfway from the old number, and at most this far. */
/** Weight lost in the first 4 weeks of eating less is mostly water and
 * glycogen. Each kg holds about 5,000 calories then, not 7,700
 * (Heymsfield 2012: about 4,860 at week 4). Counting 7,700 would make the
 * learned burn too high (T-182). */
export const EARLY_KCAL_PER_KG = 5000
export const EARLY_CUT_DAYS = 28
const LEARN_BLEND = 0.5
const MAX_LEARN_KCAL = 500

const DAY_MS = 86_400_000
const dayNo = (iso: string) => Math.round(Date.parse(iso + 'T00:00:00Z') / DAY_MS)

export interface CheckInput extends StepInput {
  currentKcal: number
  /** The goal level the steps were planned to. */
  goalKcal: number
  daysOnStep: number
  today: string
  weighIns: WeighIn[]
  /** Calories logged on each day that has food logged. */
  dayKcal: Map<string, number>
  /** The suggested target before this one, to tell a diet break (T-083). */
  previousKcal?: number | null
  /** Days since calories first went below the burn, without a break. */
  cutDays?: number
}

export interface StepCheck {
  /** Step down, stay at this level for now, or stuck at the lowest safe
   * level (T-083). "back" ends a diet break. */
  kind: 'step' | 'hold' | 'stuck' | 'back'
  kcal: number
  goalKcal: number
  /** The burn learned from weight and food, when there was enough. */
  learnedBurn: number | null
  reason: string
  /** Stuck: things to check instead of a lower number. */
  checks?: string[]
  /** Stuck after weeks of cutting: an optional break at the burn level. */
  breakKcal?: number
  /** Stuck: other ways forward the person can pick (T-047). */
  options?: StallOption[]
}

/** Ways forward when weight stops moving at the lowest safe level (T-047).
 * Ease: eat a little more and lose slower. End: stop the diet at the burn. */
export interface StallOption {
  kind: 'ease' | 'end'
  kcal: number
  reason: string
}

/** How much more "ease the goal" eats, like one step back up. */
export const EASE_KCAL = 150

/** The ease and end choices; none when calories are already at the burn. */
export function stallOptions(currentKcal: number, burn: number): StallOption[] {
  const top = round10(burn)
  if (top <= currentKcal) return []
  const ease = Math.min(top, currentKcal + EASE_KCAL)
  const out: StallOption[] = []
  if (ease < top) out.push({ kind: 'ease', kcal: ease, reason: `Eat ${fmt(ease)} calories a day. You lose slower, but it is easier.` })
  out.push({ kind: 'end', kcal: top, reason: `Stop the diet. Eat ${fmt(top)} calories a day to keep your new weight.` })
  return out
}

/** A diet break lasts this long (Byrne 2018, Peos 2021: 1-2 weeks). */
export const BREAK_DAYS = 14
/** A break is offered after this many days of eating less (8-12 weeks). */
export const BREAK_AFTER_DAYS = 56
/** Stuck: losing less than this share of the planned pace. */
const STUCK_SHARE = 0.5

/** Things to check when weight stops moving at the lowest safe level. */
export const STUCK_CHECKS = [
  'Log every bite for a week, with oil and drinks.',
  'Weigh your food on a scale when you can.',
  'Walk more: add about 2,000 steps a day.',
  'Still stuck in 2 more weeks? Talk to a doctor.',
]

/** Average weight change between two days, from the trend weight. Null
 * without a weigh-in near both ends. */
export function trendChange(weighIns: WeighIn[], today: string, days: number): { kg: number; days: number } | null {
  const trend = trendWeights(weighIns).filter((w) => w.date <= today)
  const end = trend[trend.length - 1]
  if (!end || dayNo(today) - dayNo(end.date) > 3) return null
  const start = [...trend].reverse().find((w) => dayNo(end.date) - dayNo(w.date) >= days - 3)
  if (!start) return null
  return { kg: end.kg - start.kg, days: dayNo(end.date) - dayNo(start.date) }
}

const kgText = (kg: number) => `${Math.abs(Math.round(kg * 10) / 10).toLocaleString('en-IN')} kg`

/** The real burn from 21 days of weight and 14 days of food, moved halfway
 * from the first guess. Null until there is enough (T-067d, T-150). */
export function learnBurn(burn: number, weighIns: WeighIn[], dayKcal: Map<string, number>, today: string, cutDays?: number): number | null {
  const long = trendChange(weighIns, today, LEARN_DAYS)
  if (!long) return null
  const from = dayNo(today) - long.days
  const logged = [...dayKcal].filter(([d]) => dayNo(d) > from && d <= today).map(([, k]) => k)
  if (logged.length < LEARN_LOGGED_DAYS) return null
  const eaten = logged.reduce((a, b) => a + b, 0) / logged.length
  const early = long.kg < 0 && cutDays !== undefined && cutDays <= EARLY_CUT_DAYS
  const seen = eaten - (long.kg * (early ? EARLY_KCAL_PER_KG : KCAL_PER_KG)) / long.days
  const moved = Math.max(-MAX_LEARN_KCAL, Math.min(MAX_LEARN_KCAL, LEARN_BLEND * (seen - burn)))
  return round10(burn + moved)
}

/** The weekly check before each step (spec T-067d). Null when no check is
 * due. It holds when weight already falls at the chosen pace. After 21
 * days of weight and food, it learns the real burn and moves the goal. */
export function weeklyCheck(i: CheckInput): StepCheck | null {
  if (i.daysOnStep < STEP_DAYS) return null
  // Steps only go down, so a higher target than the one before is a break.
  if (i.previousKcal && i.previousKcal < i.currentKcal) {
    if (i.daysOnStep < BREAK_DAYS) return null
    return {
      kind: 'back',
      kcal: i.previousKcal,
      goalKcal: i.goalKcal,
      learnedBurn: null,
      reason: `Your 2-week break is over. Go back to ${fmt(i.previousKcal)} calories a day?`,
    }
  }
  let goalKcal = i.goalKcal
  const learnedBurn = learnBurn(i.burn, i.weighIns, i.dayKcal, i.today, i.cutDays)
  if (learnedBurn !== null) goalKcal = calorieSteps({ ...i, burn: learnedBurn, usualKcal: null }).goalKcal
  const learnt = learnedBurn !== null ? `We now know your body. You burn about ${fmt(learnedBurn)} calories a day. ` : ''

  const pace = trendChange(i.weighIns, i.today, PACE_DAYS)
  const planned = i.rate * i.weightKg
  if (pace && planned < 0) {
    const perWeek = (pace.kg / pace.days) * 7
    if (perWeek <= planned)
      return { kind: 'hold', kcal: i.currentKcal, goalKcal, learnedBurn, reason: `You are losing about ${kgText(perWeek)} a week. That is your pace! Stay at ${fmt(i.currentKcal)} calories for now.` }
  }
  if (i.currentKcal <= goalKcal) return stuckCheck(i, goalKcal, learnedBurn, pace)
  const kcal = Math.max(goalKcal, i.currentKcal - STEP_KCAL)
  const atGoal = kcal === goalKcal ? ' This is your goal level.' : ''
  return { kind: 'step', kcal, goalKcal, learnedBurn, reason: `${learnt}Ready for your next step? Eat about ${fmt(kcal)} calories a day from today.${atGoal}` }
}

/** At the goal level, when that is the lowest safe level and weight has
 * barely moved in 2 weeks: checks to try, never a lower number (T-083).
 * After 8 weeks of eating less, a 2-week break may be offered too. */
function stuckCheck(i: CheckInput, goalKcal: number, learnedBurn: number | null, pace: { kg: number; days: number } | null): StepCheck | null {
  const burn = learnedBurn ?? i.burn
  const planned = i.rate * i.weightKg
  if (!pace || planned >= 0 || !calorieSteps({ ...i, burn, usualKcal: null }).atFloor) return null
  const perWeek = (pace.kg / pace.days) * 7
  if (perWeek <= planned * STUCK_SHARE) return null
  const checks = [...STUCK_CHECKS]
  const canBreak = (i.cutDays ?? 0) >= BREAK_AFTER_DAYS && round10(burn) > i.currentKcal
  if (canBreak) checks.push(`You have eaten less for ${Math.floor(i.cutDays! / 7)} weeks. A 2-week break at the calories you burn may help.`)
  return {
    kind: 'stuck',
    kcal: i.currentKcal,
    goalKcal,
    learnedBurn,
    reason: 'Your weight has not moved much in 2 weeks. You are at the lowest safe calories.',
    checks,
    ...(canBreak && { breakKcal: round10(burn) }),
    options: stallOptions(i.currentKcal, burn),
  }
}
