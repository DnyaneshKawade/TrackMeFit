// BMI, goal pace and the end-of-onboarding plan. Pure; every result carries
// the sentence the screen shows, so the reason is always visible.

import type { CoachAdvice } from '../engine/coach'
import {
  bmi,
  calorieTarget,
  gainLadder,
  indianBmiBand,
  initialExpenditure,
  KCAL_PER_KG,
  MAX_GAIN_KG_PER_WEEK,
  MAX_GAIN_RATE,
  surplusKcal,
  type BmiBand,
  type DayType,
  type Macros,
} from '../engine/diet'
import { dailyTargets } from '../engine/nutrients'
import { calorieSteps, learnBurn, weeklyCheck, type StepPlan } from '../engine/steps'
export { LEARN_DAYS } from '../engine/steps'
import type { WeighIn } from '../engine/diet'
import { shiftDate } from '../log/types'
import type { DietTarget } from '../targets/types'
import { NORMAL_BMI } from './steady'
import { ageOn, gentleOnly, noDeficit, type Activity, type Experience, type GoalChoice, type ProfileInfo } from './types'

/** Indian adult cut-offs: normal is 18.5 to 22.9 (kept in ./steady). */
export { NORMAL_BMI }

const BAND_WORDS: Record<BmiBand, string> = {
  under: 'underweight',
  normal: 'in the healthy range',
  overweight: 'overweight',
  obese: 'in the obese range',
}

export interface BmiResult {
  value: number
  band: BmiBand
  /** Weights with a normal BMI at this height, in whole kg. */
  healthyMinKg: number
  healthyMaxKg: number
  message: string
}

export function bmiResult(weightKg: number, heightCm: number): BmiResult {
  const value = Math.round(bmi(weightKg, heightCm) * 10) / 10
  const band = indianBmiBand(value)
  const m2 = (heightCm / 100) ** 2
  const healthyMinKg = Math.ceil(NORMAL_BMI.min * m2)
  const healthyMaxKg = Math.floor(NORMAL_BMI.max * m2)
  const message =
    `BMI ${value}: ${BAND_WORDS[band]} for Indian adults. ` +
    `At your height that’s ${healthyMinKg} to ${healthyMaxKg} kg. ` +
    'BMI can’t tell muscle from fat. Use it only as a rough guide.'
  return { value, band, healthyMinKg, healthyMaxKg, message }
}

/** Waist sizes where health risk rises for Indian adults. */
export const WAIST_LIMIT_CM = { male: 90, female: 80 } as const

export function waistNote(waistCm: number, sex: 'male' | 'female'): string {
  const limit = WAIST_LIMIT_CM[sex]
  return waistCm >= limit
    ? `For Indian ${sex === 'male' ? 'men' : 'women'}, a waist of ${limit} cm or more is risky. Bringing it down matters more than the scale.`
    : `Your waist is under ${limit} cm. Health risk starts to rise above that.`
}

export interface Pace {
  rate: number
  label: string
  note: string
  /** The pace we suggest for this person. */
  recommended?: boolean
}

/** What we know about the person when choosing paces. */
export interface PaceBody {
  weightKg: number
  heightCm: number
  ageYears: number
}

const pctText = (r: number) => `${Number(Math.abs(r * 100).toFixed(3))} %`

/** Below this BMI we suggest no calorie targets at all: eating less, or
 * suddenly more, needs a doctor (NICE CG32; WHO thinness grades). */
export const DOCTOR_FIRST_BMI = 17
/** "Faster" loss is only offered from this BMI: bigger cuts suit more body
 * fat (ISSN 2017; Indian obese cut-off). */
export const FASTER_LOSS_BMI = 25

/** The most weight a person should lose a week, as a share of their weight:
 * leaner people lose more muscle when going fast (Helms 2014; Garthe 2011). */
export function maxLossRate(bmiValue: number): number {
  if (bmiValue >= 25) return 0.01
  if (bmiValue >= 23) return 0.0075
  return 0.005
}

/** BMI to one decimal, as the screen shows it, so the rules match what people read. */
const shownBmi = (weightKg: number, heightCm: number) => Math.round(bmi(weightKg, heightCm) * 10) / 10

/** Why losing weight isn't offered for this body, or null when it is (T-071). */
export function noLossReason(body: PaceBody | undefined): string | null {
  if (!body) return null
  const value = shownBmi(body.weightKg, body.heightCm)
  if (value < DOCTOR_FIRST_BMI) return 'Your weight is very low for your height. Please see a doctor before you change what you eat.'
  if (value < 18.5) return 'You are already underweight, so losing weight isn’t safe. Try “Build muscle and gain weight” or “Stay as I am”.'
  return null
}

/** Pace choices for a goal, with the recommended one marked. */
export function paceOptions(goal: GoalChoice, experience: Experience, medical: Record<string, boolean>, body?: PaceBody): Pace[] {
  const pct = (r: number) => `${pctText(r)} of your weight a week`
  if (goal === 'lose') {
    if (noDeficit(medical) || noLossReason(body)) return []
    const gentle = { rate: -0.0025, label: 'Gentle', note: `${pct(-0.0025)}. The easiest to follow.` }
    if (gentleOnly(medical)) return [{ ...gentle, recommended: true }]
    const options: Pace[] = [
      { rate: -0.005, label: 'Steady', note: `${pct(-0.005)}. Keeps muscle and is easy to follow.`, recommended: true },
      gentle,
    ]
    // Without a known weight, the safer choices only.
    if (body && shownBmi(body.weightKg, body.heightCm) >= FASTER_LOSS_BMI)
      options.push({ rate: -0.0075, label: 'Faster', note: `${pct(-0.0075)}. Harder; hunger and tiredness are more likely.` })
    return options
  }
  if (goal === 'gain') return gainPaces(experience, medical, body)
  return []
}

/** Build-muscle paces (spec T-059). Faster gain mostly adds fat, not more
 * muscle (Garthe 2013, Helms 2023), so the notes say so plainly. */
function gainPaces(experience: Experience, medical: Record<string, boolean>, body?: PaceBody): Pace[] {
  if (noDeficit(medical)) return []
  const [lean, steady, faster] = gainLadder(experience)
  const band = body ? indianBmiBand(bmi(body.weightKg, body.heightCm)) : 'normal'
  const adult = !body || body.ageYears >= 18
  const pct = (r: number) => `${pctText(r)} of your weight a week`
  const amounts = (rate: number) => {
    if (!body) return `${pct(rate)}.`
    const kg = Math.round(rate * body.weightKg * 100) / 100
    return `${pctText(rate)} of your weight a week. That is about ${kg} kg a week. You eat ${surplusKcal(rate, body.weightKg)} extra calories a day.`
  }
  const pace = (rate: number, label: string, text: string): Pace => ({ rate, label, note: `${amounts(rate)} ${text}` })
  const leanPace = pace(lean, 'Lean', 'Slow and clean: most of what you gain is muscle.')

  if (gentleOnly(medical)) {
    const care = medical.eatingDisorder ? ' If doctors are helping you gain back weight, follow their plan.' : ''
    return [{ ...leanPace, note: `${leanPace.note} Because of your health answers, we keep the pace gentle.${care}`, recommended: true }]
  }
  if (band === 'obese') {
    return [{ ...leanPace, note: `${leanPace.note} “Lose fat and build muscle” may suit your weight better.`, recommended: true }]
  }
  const options: Pace[] = [leanPace, pace(steady, 'Steady', 'A good mix of muscle and size for most people.')]
  if (band !== 'overweight' && adult) options.push(pace(faster, 'Faster', 'The scale moves sooner; more of the gain will be fat.'))
  if (band === 'under' && adult && body) {
    const catchUp = Math.min(MAX_GAIN_RATE, MAX_GAIN_KG_PER_WEEK / body.weightKg)
    const healthyMin = bmiResult(body.weightKg, body.heightCm).healthyMinKg
    if (catchUp > faster + 1e-9) {
      const kg = Math.round(catchUp * body.weightKg * 100) / 100
      options.push({
        rate: catchUp,
        label: 'Catch up',
        note: `About ${kg} kg a week and ${surplusKcal(catchUp, body.weightKg)} extra calories a day. Reach a healthy weight sooner. More of the gain is fat. That is fine while you are underweight. Switch to Steady once you reach ${healthyMin} kg.`,
      })
    }
  }
  const pick = band === 'under' ? (adult ? faster : steady) : band === 'normal' && experience === 'beginner' ? steady : lean
  return options.map((o) => (o.rate === pick ? { ...o, recommended: true } : o))
}

/** The pace to select: the recommended one, or the first. */
export const recommendedPace = (paces: Pace[]) => paces.find((x) => x.recommended) ?? paces[0]

/** Checks an optional target weight against the goal. Null when fine. */
export function checkTargetWeight(text: string, currentKg: number, goal: GoalChoice | null): string | null {
  if (!text.trim()) return null
  const t = Number(text)
  if (!Number.isFinite(t) || t < 20 || t > 350) return 'Target weight should be between 20 and 350 kg.'
  if (goal === 'lose' && t >= currentKg) return 'To lose fat, the target should be below your weight today.'
  if (goal === 'gain' && t <= currentKg) return 'To gain, the target should be above your weight today.'
  return null
}

export interface Timeline {
  weeks: number
  /** yyyy-mm-dd of the expected arrival. */
  byDate: string
  message: string
}

const monthOf = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

const dayMonth = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })

/** How long reaching the target takes at a weekly rate. Long goals start with
 * a nearer first milestone (2 kg) and are said in months (spec T-059). */
export function goalTimeline(currentKg: number, targetKg: number, rate: number, today: string): Timeline | null {
  if (!rate || targetKg === currentKg) return null
  const perWeek = Math.abs(rate) * currentKg
  const gap = Math.abs(targetKg - currentKg)
  const weeks = Math.max(1, Math.ceil(gap / perWeek))
  const byDate = shiftDate(today, weeks * 7)
  const pace = Math.round(perWeek * 100) / 100
  const span = weeks > 12 ? `about ${Math.round(weeks / 4.35)} months` : `around ${weeks} weeks`
  let message = `At about ${pace} kg a week, you reach ${targetKg} kg by ${monthOf(byDate)}. That is ${span}.`
  if (weeks > 8) {
    const firstKg = Math.min(2, gap)
    const first = shiftDate(today, Math.max(1, Math.ceil(firstKg / perWeek)) * 7)
    message = `First ${Math.round(firstKg * 10) / 10} kg by ${dayMonth(first)}. ${message}`
  }
  return { weeks, byDate, message }
}

const fullDate = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86_400_000)

/** The latest event date allowed, in days from today. */
export const MAX_EVENT_DAYS = 730

/** Checks an optional event date (spec T-041b). Empty is fine. */
export function checkEventDate(text: string, today: string): string | null {
  if (!text.trim()) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(Date.parse(text))) return 'Enter a date.'
  if (text <= today) return 'Pick a date after today.'
  if (daysBetween(today, text) > MAX_EVENT_DAYS) return 'Pick a date within 2 years.'
  return null
}

/** What the pace means for an event like a wedding or trip (spec T-041b).
 * Only says what happens at the chosen pace; it never changes the pace. */
export function eventNote(currentKg: number, targetKg: number | null, rate: number, today: string, eventDate: string | null): string | null {
  if (!rate || !eventDate || checkEventDate(eventDate, today)) return null
  const weeks = daysBetween(today, eventDate) / 7
  const when = fullDate(eventDate)
  const perWeek = Math.abs(rate) * currentKg
  const expected = Math.round((currentKg + Math.sign(rate) * perWeek * weeks) * 10) / 10
  if (targetKg === null) return `At this pace, you’d be about ${expected} kg on ${when}.`
  const t = goalTimeline(currentKg, targetKg, rate, today)
  if (t && t.byDate <= eventDate) return `You will reach ${targetKg} kg before your event on ${when}!`
  const needed = Math.round((Math.abs(targetKg - currentKg) / weeks) * 100) / 100
  return (
    `On ${when}, you’d be about ${expected} kg, not ${targetKg} kg. ` +
    `Reaching ${targetKg} kg by then needs about ${needed} kg a week. ` +
    'That is too fast to be safe. Pick a closer target first. Or reach it a bit later.'
  )
}

const DAY_TYPE: Record<Activity, DayType> = { desk: 'desk', on_feet: 'onFeet', physical: 'physical' }

export interface Plan {
  maintenance: { low: number; high: number; message: string }
  /** How today's eating compares with maintenance; null without a typical day. */
  intakeNote: string | null
  timeline: Timeline | null
  /** What the pace means for the event date; null without one. */
  eventNote: string | null
  /** Suggested targets; null when we don't suggest any. When losing, these
   * are for week 1 of the steps. */
  suggested: Macros | null
  /** Weekly calorie steps down to the goal level; null when not losing. */
  steps: StepPlan | null
  /** Why these targets, or why none. */
  reasons: string[]
}

const round50 = (n: number) => Math.round(n / 50) * 50

/** The end-of-onboarding summary. Suggestions are only offered; the person
 * accepts them or sets their own. */
export function buildPlan(p: ProfileInfo, weightKg: number, today: string): Plan {
  const tdee = initialExpenditure({
    sex: p.sex!,
    weightKg,
    heightCm: p.heightCm!,
    ageYears: ageOn(p.birthDate!, today),
    dayType: DAY_TYPE[p.activity!],
    trainingDaysPerWeek: p.trainingDays!,
  })
  const low = round50(tdee * 0.9)
  const high = round50(tdee * 1.1)
  const maintenance = {
    low,
    high,
    message: `You likely burn about ${low.toLocaleString('en-IN')} to ${high.toLocaleString('en-IN')} calories a day. This is a first guess. It gets better after 2 to 3 weeks of logging.`,
  }

  let intakeNote: string | null = null
  if (p.currentDiet?.kcal) {
    const k = p.currentDiet.kcal
    intakeNote =
      k < low
        ? `Your usual day is about ${k.toLocaleString('en-IN')} calories. That is less than you burn, or some foods were missed. Logging for a week will tell.`
        : k > high
          ? `Your usual day is about ${k.toLocaleString('en-IN')} calories. That is more than you burn, so your weight may go up.`
          : `Your usual day is about ${k.toLocaleString('en-IN')} calories. That is about what you burn, so your weight may stay steady.`
  }

  const timeline =
    p.targetWeightKg !== null && p.goalRate ? goalTimeline(weightKg, p.targetWeightKg, p.goalRate, today) : null
  const event = p.goalRate ? eventNote(weightKg, p.targetWeightKg, p.goalRate, today, p.eventDate) : null

  const reasons: string[] = []
  if ((p.goal === 'lose' || p.goal === 'gain') && noDeficit(p.medical)) {
    reasons.push('We don’t suggest calorie targets during pregnancy or breastfeeding. Set them with your doctor, or track without targets.')
    return { maintenance, intakeNote, timeline, eventNote: event, suggested: null, steps: null, reasons }
  }
  // Very low weight: no targets of any kind, only a doctor (T-071).
  const bmiValue = shownBmi(weightKg, p.heightCm!)
  if (bmiValue < DOCTOR_FIRST_BMI) {
    reasons.push('Your weight is very low for your height. So we don’t suggest targets. Please see a doctor first. You can still track food and training.')
    return { maintenance, intakeNote, timeline, eventNote: event, suggested: null, steps: null, reasons }
  }
  const asked = p.goal === 'lose' || p.goal === 'gain' ? (p.goalRate ?? 0) : p.goal === 'recomp' ? -0.0025 : 0
  // A saved pace is kept within today's safe limits: no loss when
  // underweight, and no faster loss than the body allows (T-071).
  // Under 18 follows the same rules; only a parent's yes differs (T-122).
  const rate = asked < 0 ? (bmiValue < 18.5 ? 0 : Math.max(asked, -maxLossRate(bmiValue))) : asked
  if (asked < 0 && rate === 0) reasons.push('You are underweight, so we don’t suggest eating less. Calories are set to keep your weight steady.')
  // Losing: start at the burn and step down each week (T-067a).
  const steps = rate < 0 ? calorieSteps({ burn: tdee, weightKg, rate, sex: p.sex!, usualKcal: p.currentDiet?.kcal ?? null }) : null
  const kcal = steps ? steps.steps[0] : calorieTarget({ tdee, weightKg, rate, sex: p.sex! })
  const daily = dailyTargets({ kcal, weightKg, heightCm: p.heightCm!, kidneyDisease: !!p.medical.kidney, ageYears: ageOn(p.birthDate!, today) })
  const suggested = daily.values
  if (steps) {
    reasons.push(...steps.reasons)
    const kgWeek = Math.round((((tdee - steps.goalKcal) * 7) / KCAL_PER_KG) * 20) / 20
    if (kgWeek > 0) reasons.push(`At your goal level, you’d lose about ${kgWeek} kg a week.`)
  } else if (rate > 0) {
    const r = Math.min(MAX_GAIN_RATE, rate)
    reasons.push(`Calories are set to gain ${pctText(r)} of your weight a week. You eat ${surplusKcal(r, weightKg)} calories a day more than you burn.`)
  }
  else reasons.push('Calories are set to keep your weight where it is.')
  if (p.goal === 'recomp') reasons.push('This goal is to lose fat and build muscle. Eat a little less than you burn. Eat plenty of protein.')
  reasons.push(...daily.reasons)
  return { maintenance, intakeNote, timeline, eventNote: event, suggested, steps, reasons }
}

export interface NextStep {
  values: Macros
  message: string
  /** Stay at this level for now: the person only taps OK. */
  hold: boolean
  /** Stuck at the lowest safe level: things to check (T-083). */
  checks?: string[]
  /** Stuck after weeks of eating less: an optional 2-week break. */
  breakValues?: Macros
  /** Stuck: eat a little more, or stop the diet (T-047). Saved as the person's own targets. */
  stallChoices?: { kind: 'ease' | 'end'; values: Macros; reason: string }[]
}

/** The burn learned from the person's own weight and food, or null until
 * there are 3 weeks of it (T-150). Needs the setup answers. */
export function bodyLearned(p: ProfileInfo, weightKg: number, today: string, weighIns: WeighIn[], dayKcal: Map<string, number>): number | null {
  if (!p.sex || !p.heightCm || !p.birthDate || !p.activity || p.trainingDays === null || !p.goal) return null
  const plan = buildPlan(p, weightKg, today)
  const guess = plan.steps?.burn ?? (plan.maintenance.low + plan.maintenance.high) / 2
  return learnBurn(guess, weighIns, dayKcal, today)
}

/** Weight and food the weekly check looks at (T-067d). */
export interface CheckData {
  weighIns: WeighIn[]
  /** Calories logged on each day with food logged. */
  dayKcal: Map<string, number>
  /** Every target the person has had, oldest first, for diet breaks (T-083). */
  history?: DietTarget[]
  /** This week's coach advice (T-230). When it keeps calories the same, a
   * step down becomes a hold, so the Food tab and the coach agree. */
  coach?: CoachAdvice | null
}

/** The suggested target before the current one, and days since calories
 * first went below the burn without a break in between (T-083). */
export function cutHistory(history: DietTarget[], current: DietTarget, burn: number, today: string): { previousKcal: number | null; cutDays: number } {
  const i = history.findIndex((t) => t.id === current.id)
  // Without the current target in the history, only it is known.
  const upTo = i < 0 ? [current] : history.slice(0, i + 1)
  const before = upTo.length > 1 ? upTo[upTo.length - 2] : null
  const previousKcal = before && before.source === 'suggested' ? before.kcal : null
  let start: string | null = null
  for (let k = upTo.length - 1; k >= 0 && upTo[k].source === 'suggested' && upTo[k].kcal < burn; k--) start = upTo[k].startsOn
  return { previousKcal, cutDays: start ? daysBetween(start, today) : 0 }
}

/** The weekly check for a person on suggested targets: the next step, a
 * reason to stay for now, or null. Nothing changes until they tap
 * (T-067a, T-067d). */
export function nextStep(p: ProfileInfo, weightKg: number, target: DietTarget, today: string, userId: string, data: CheckData = { weighIns: [], dayKcal: new Map() }): NextStep | null {
  // Targets set by hand or by a coach are never stepped.
  if (target.source !== 'suggested' || target.setBy !== userId) return null
  const plan = buildPlan(p, weightKg, today)
  if (!plan.steps || !plan.suggested) return null
  const { previousKcal, cutDays } = cutHistory(data.history ?? [], target, plan.steps.burn, today)
  const check = weeklyCheck({
    previousKcal,
    cutDays,
    burn: plan.steps.burn,
    rate: plan.steps.rate,
    weightKg,
    sex: p.sex!,
    currentKcal: target.kcal,
    goalKcal: plan.steps.goalKcal,
    daysOnStep: daysBetween(target.startsOn, today),
    today,
    weighIns: data.weighIns,
    dayKcal: data.dayKcal,
  })
  if (!check) return null
  const values = (kcal: number) => dailyTargets({ kcal, weightKg, heightCm: p.heightCm!, kidneyDisease: !!p.medical.kidney, ageYears: ageOn(p.birthDate!, today) }).values
  if (check.kind === 'step' && data.coach?.holdCalories)
    return { values: values(target.kcal), message: `Your weekly check says: ${data.coach.title.toLowerCase()}. Stay at ${target.kcal.toLocaleString('en-IN')} calories this week.`, hold: true }
  return {
    values: values(check.kcal),
    message: check.reason,
    hold: check.kind === 'hold' || check.kind === 'stuck',
    ...(check.checks && { checks: check.checks }),
    ...(check.breakKcal && { breakValues: values(check.breakKcal) }),
    ...(check.options?.length && { stallChoices: check.options.map((o) => ({ kind: o.kind, values: values(o.kcal), reason: o.reason })) }),
  }
}

