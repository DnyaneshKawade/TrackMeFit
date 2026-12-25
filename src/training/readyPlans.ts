// Ready-made workout plans (spec T-135): 16 plans in plain words, and the
// one that best fits the person's answers, with reasons. Pure data and
// functions, no I/O. A picked plan opens in the plan editor like any plan;
// the engine still sets weekly sets and weights.

import { OLDER_AGE, type Experience, type Muscle, type Priority } from '../engine/training'
import { exerciseById } from './exercises'
import { repRange, type Where } from './starterPlan'
import type { Plan } from './types'

/** An exercise id, its sets, and reps when they differ from the usual range. */
type Item = [id: string, sets: number, reps?: [number, number]]
type Day = [name: string, items: Item[]]

export interface ReadyPlan {
  id: string
  name: string
  /** One plain line: days a week, where, who for. */
  line: string
  days: Day[]
  levels: Experience[]
  /** The kit it needs: a gym, dumbbells at home, or nothing. */
  kit: Where
  /** A plan that trains some muscles more (RP's "specialisation"). */
  focus?: Partial<Record<Muscle, Priority>>
  /** Made for people 60 and over (T-082l). */
  older?: boolean
}

const ALL: Experience[] = ['beginner', 'intermediate', 'advanced']
const STRENGTH: [number, number] = [5, 8]
const HEAVY: [number, number] = [4, 6]

const LOWER_A: Day = ['Legs A', [['back-squat', 3], ['romanian-deadlift', 3], ['leg-extension', 2], ['seated-leg-curl', 2], ['standing-calf-raise', 3]]]
const LOWER_B: Day = ['Legs B', [['leg-press', 3], ['hip-thrust', 3], ['lying-leg-curl', 3], ['seated-calf-raise', 3], ['cable-crunch', 2]]]
const UPPER: Item[] = [['bench-press', 3], ['seated-cable-row', 3], ['db-shoulder-press', 2], ['lat-pulldown', 3], ['db-curl', 2], ['triceps-pushdown', 2]]

const STARTER_A: Item[] = [['leg-press', 3], ['machine-chest-press', 3], ['lat-pulldown', 3], ['seated-leg-curl', 2], ['lateral-raise', 2], ['cable-curl', 2]]
const HOME_A: Item[] = [['goblet-squat', 3], ['db-bench-press', 3], ['db-row', 3], ['db-rdl', 2], ['lateral-raise', 2], ['db-curl', 2]]
const ANYWHERE_A: Item[] = [['bodyweight-squat', 3, [12, 20]], ['push-up', 3], ['inverted-row', 3], ['glute-bridge', 2], ['pike-push-up', 2], ['crunch', 2]]
const LIFE_A: Item[] = [['goblet-squat', 2], ['db-bench-press', 2], ['db-row', 2], ['glute-bridge', 2], ['lateral-raise', 2], ['farmers-walk', 2]]

export const READY_PLANS: ReadyPlan[] = [
  {
    id: 'fit-in-2-days',
    name: 'Fit in 2 Days',
    line: '2 days a week at the gym. Good for busy weeks.',
    levels: ALL,
    kit: 'gym',
    days: [
      ['Full body A', [['back-squat', 3], ['bench-press', 3], ['seated-cable-row', 3], ['romanian-deadlift', 2], ['lateral-raise', 3], ['db-curl', 2]]],
      ['Full body B', [['leg-press', 3], ['incline-db-press', 3], ['lat-pulldown', 3], ['seated-leg-curl', 2], ['db-shoulder-press', 2], ['triceps-pushdown', 2]]],
    ],
  },
  {
    id: 'strong-start',
    name: 'Strong Start',
    line: '3 days a week at the gym. For people new to lifting.',
    levels: ['beginner'],
    kit: 'gym',
    days: [
      ['Full body A', STARTER_A],
      ['Full body B', [['goblet-squat', 3], ['db-bench-press', 3], ['seated-cable-row', 3], ['db-rdl', 2], ['machine-shoulder-press', 2], ['triceps-pushdown', 2]]],
      ['Full body A again', STARTER_A],
    ],
  },
  {
    id: 'get-strong',
    name: 'Get Strong',
    line: '3 days a week at the gym. Big lifts come first.',
    levels: ['beginner', 'intermediate'],
    kit: 'gym',
    days: [
      ['Strength A', [['back-squat', 3, STRENGTH], ['bench-press', 3, STRENGTH], ['barbell-row', 3], ['romanian-deadlift', 2], ['face-pull', 2], ['cable-crunch', 2]]],
      ['Strength B', [['deadlift', 2, STRENGTH], ['overhead-press', 3, STRENGTH], ['pull-up', 3], ['leg-press', 3], ['db-curl', 2], ['triceps-pushdown', 2]]],
      ['Strength C', [['back-squat', 3, STRENGTH], ['incline-bench-press', 3], ['lat-pulldown', 3], ['seated-leg-curl', 2], ['lateral-raise', 3]]],
    ],
  },
  {
    id: 'strong-and-fit',
    name: 'Strong and Fit',
    line: '4 days a week at the gym. Upper and lower body take turns.',
    levels: ['intermediate', 'advanced'],
    kit: 'gym',
    days: [
      ['Upper A', [['bench-press', 3], ['seated-cable-row', 3], ['db-shoulder-press', 3], ['lat-pulldown', 3], ['db-curl', 2], ['overhead-triceps-extension', 2]]],
      ['Lower A', [['back-squat', 3], ['romanian-deadlift', 3], ['leg-extension', 2], ['seated-leg-curl', 3], ['standing-calf-raise', 3]]],
      ['Upper B', [['incline-db-press', 3], ['pull-up', 3], ['chest-supported-row', 3], ['lateral-raise', 3], ['face-pull', 2], ['hammer-curl', 2]]],
      ['Lower B', [['leg-press', 3], ['hip-thrust', 3], ['walking-lunge', 2], ['lying-leg-curl', 3], ['seated-calf-raise', 3], ['cable-crunch', 2]]],
    ],
  },
  {
    id: 'big-and-strong',
    name: 'Big and Strong',
    line: '4 days a week at the gym. Two heavy days and two muscle days.',
    levels: ['intermediate', 'advanced'],
    kit: 'gym',
    days: [
      ['Upper heavy', [['bench-press', 4, HEAVY], ['barbell-row', 4, HEAVY], ['overhead-press', 3, STRENGTH], ['pull-up', 3, STRENGTH], ['barbell-curl', 2], ['skull-crusher', 2]]],
      ['Lower heavy', [['back-squat', 4, HEAVY], ['deadlift', 3, HEAVY], ['leg-press', 3], ['lying-leg-curl', 3], ['standing-calf-raise', 3]]],
      ['Upper muscle', [['incline-db-press', 3], ['seated-cable-row', 3], ['cable-fly', 3], ['lat-pulldown', 3], ['lateral-raise', 3], ['incline-db-curl', 2], ['triceps-pushdown', 2]]],
      ['Lower muscle', [['hack-squat', 3], ['romanian-deadlift', 3], ['leg-extension', 3], ['seated-leg-curl', 3], ['seated-calf-raise', 3], ['cable-crunch', 2]]],
    ],
  },
  {
    id: 'muscle-plus',
    name: 'Muscle Plus',
    line: '5 days a week at the gym. Upper, lower, push, pull and legs.',
    levels: ['intermediate', 'advanced'],
    kit: 'gym',
    days: [
      ['Upper', UPPER],
      ['Lower', LOWER_A[1]],
      ['Push', [['incline-db-press', 3], ['machine-chest-press', 2], ['overhead-press', 2], ['lateral-raise', 3], ['overhead-triceps-extension', 3]]],
      ['Pull', [['pull-up', 3], ['chest-supported-row', 3], ['face-pull', 3], ['incline-db-curl', 3], ['hammer-curl', 2]]],
      ['Legs', [['leg-press', 3], ['hip-thrust', 3], ['walking-lunge', 2], ['lying-leg-curl', 3], ['seated-calf-raise', 3], ['cable-crunch', 2]]],
    ],
  },
  {
    id: 'full-power',
    name: 'Full Power',
    line: '6 days a week at the gym. Push, pull and legs, twice.',
    levels: ['advanced'],
    kit: 'gym',
    days: [
      ['Push A', [['bench-press', 4], ['overhead-press', 3], ['incline-db-press', 3], ['lateral-raise', 3], ['triceps-pushdown', 3], ['cable-fly', 2]]],
      ['Pull A', [['deadlift', 2, STRENGTH], ['pull-up', 3], ['barbell-row', 3], ['face-pull', 3], ['barbell-curl', 3], ['hammer-curl', 2]]],
      ['Legs A', [['back-squat', 4], ['romanian-deadlift', 3], ['leg-extension', 3], ['lying-leg-curl', 3], ['standing-calf-raise', 3]]],
      ['Push B', [['incline-bench-press', 3], ['db-shoulder-press', 3], ['machine-chest-press', 3], ['cable-lateral-raise', 3], ['overhead-triceps-extension', 3]]],
      ['Pull B', [['lat-pulldown', 3], ['seated-cable-row', 3], ['chest-supported-row', 2], ['rear-delt-fly', 3], ['incline-db-curl', 3], ['cable-crunch', 2]]],
      ['Legs B', [['hack-squat', 3], ['hip-thrust', 3], ['bulgarian-split-squat', 2], ['seated-leg-curl', 3], ['seated-calf-raise', 3]]],
    ],
  },
  {
    id: 'home-strong',
    name: 'Home Strong',
    line: '3 days a week at home with dumbbells. For any level.',
    levels: ALL,
    kit: 'home',
    days: [
      ['Full body A', HOME_A],
      ['Full body B', [['bulgarian-split-squat', 3], ['push-up', 3], ['chest-supported-db-row', 3], ['db-hip-thrust', 2], ['db-shoulder-press', 2], ['db-overhead-extension', 2]]],
      ['Full body C', [['db-squat', 3], ['db-floor-press', 3], ['db-row-two-arm', 3], ['single-leg-rdl', 2], ['hammer-curl', 2], ['db-calf-raise', 3]]],
    ],
  },
  {
    id: 'home-strong-plus',
    name: 'Home Strong Plus',
    line: '4 days a week at home with dumbbells. Upper and lower body take turns.',
    levels: ['intermediate', 'advanced'],
    kit: 'home',
    days: [
      ['Upper A', [['db-bench-press', 3], ['db-row', 3], ['db-shoulder-press', 3], ['push-up', 2], ['db-curl', 2], ['db-overhead-extension', 2]]],
      ['Lower A', [['goblet-squat', 3], ['db-rdl', 3], ['walking-lunge', 2], ['db-leg-curl', 2], ['db-calf-raise', 3]]],
      ['Upper B', [['db-floor-press', 3], ['chest-supported-db-row', 3], ['lateral-raise', 3], ['db-rear-delt-raise', 2], ['hammer-curl', 2], ['db-kickback', 2]]],
      ['Lower B', [['bulgarian-split-squat', 3], ['db-hip-thrust', 3], ['single-leg-rdl', 2], ['db-step-up', 2], ['single-leg-calf-raise', 3]]],
    ],
  },
  {
    id: 'fit-anywhere',
    name: 'Fit Anywhere',
    line: '3 days a week with no equipment. For people new to lifting.',
    levels: ['beginner'],
    kit: 'none',
    days: [
      ['Full body A', ANYWHERE_A],
      ['Full body B', [['reverse-lunge', 3, [10, 15]], ['incline-push-up', 3], ['superman', 2], ['single-leg-hip-thrust', 2], ['bench-dip', 2], ['bodyweight-calf-raise', 3]]],
      ['Full body A again', ANYWHERE_A],
    ],
  },
  {
    id: 'strong-legs',
    name: 'Strong Legs',
    line: '4 days a week at the gym. Extra work for legs and glutes.',
    levels: ALL,
    kit: 'gym',
    focus: { quads: 'more', glutes: 'more' },
    days: [
      LOWER_A,
      ['Upper A', [['bench-press', 3], ['lat-pulldown', 3], ['db-shoulder-press', 2], ['seated-cable-row', 2], ['db-curl', 2]]],
      ['Legs B', [['hip-thrust', 4], ['leg-press', 3], ['bulgarian-split-squat', 2], ['lying-leg-curl', 3], ['hip-abduction', 2]]],
      ['Upper B', [['incline-db-press', 3], ['chest-supported-row', 3], ['lateral-raise', 2], ['triceps-pushdown', 2], ['cable-crunch', 2]]],
    ],
  },
  {
    id: 'big-arms',
    name: 'Big Arms',
    line: '5 days a week at the gym. Extra work for your arms.',
    levels: ['intermediate', 'advanced'],
    kit: 'gym',
    focus: { biceps: 'more', triceps: 'more' },
    days: [
      ['Upper A', UPPER],
      LOWER_A,
      ['Arms', [['close-grip-bench', 3], ['barbell-curl', 3], ['overhead-triceps-extension', 3], ['incline-db-curl', 3], ['hammer-curl', 2], ['lateral-raise', 3]]],
      ['Upper B', [['incline-db-press', 3], ['pull-up', 3], ['chest-supported-row', 3], ['lateral-raise', 3], ['cable-curl', 3], ['db-overhead-extension', 3]]],
      LOWER_B,
    ],
  },
  {
    id: 'big-chest',
    name: 'Big Chest',
    line: '5 days a week at the gym. Extra work for chest and shoulders.',
    levels: ['intermediate', 'advanced'],
    kit: 'gym',
    focus: { chest: 'more', sideDelts: 'more' },
    days: [
      ['Upper A', [['bench-press', 3], ['seated-cable-row', 3], ['cable-lateral-raise', 3], ['lat-pulldown', 3], ['db-curl', 2], ['triceps-pushdown', 2]]],
      LOWER_A,
      ['Chest and shoulders', [['incline-bench-press', 3], ['machine-chest-press', 3], ['cable-fly', 3], ['lateral-raise', 3], ['db-shoulder-press', 2]]],
      ['Upper B', [['incline-db-press', 3], ['pec-deck', 2], ['pull-up', 3], ['chest-supported-row', 3], ['overhead-press', 2], ['overhead-triceps-extension', 2]]],
      LOWER_B,
    ],
  },
  {
    id: 'strong-back',
    name: 'Strong Back',
    line: '5 days a week at the gym. Extra work for your back.',
    levels: ['intermediate', 'advanced'],
    kit: 'gym',
    focus: { back: 'more' },
    days: [
      ['Upper A', UPPER],
      LOWER_A,
      ['Back', [['pull-up', 3], ['barbell-row', 3], ['straight-arm-pulldown', 2], ['face-pull', 3], ['hammer-curl', 2]]],
      ['Upper B', [['incline-db-press', 3], ['chest-supported-row', 3], ['close-grip-pulldown', 3], ['lateral-raise', 3], ['rear-delt-fly', 2], ['overhead-triceps-extension', 2]]],
      LOWER_B,
    ],
  },
  {
    id: 'fit-for-life',
    name: 'Fit for Life (60 and above)',
    line: '3 days a week, at home or the gym. Gentle, with a carry move.',
    levels: ALL,
    kit: 'home',
    older: true,
    days: [
      ['Full body A', LIFE_A],
      ['Full body B', [['db-step-up', 2], ['incline-push-up', 2], ['chest-supported-db-row', 2], ['db-rdl', 2], ['db-shoulder-press', 2], ['db-calf-raise', 2]]],
      ['Full body A again', LIFE_A],
    ],
  },
  {
    id: 'small-gym',
    name: 'Small Gym Plan',
    line: '3 days a week. Needs only bars, dumbbells and a bench.',
    levels: ALL,
    kit: 'gym',
    days: [
      ['Full body A', [['back-squat', 3], ['bench-press', 3], ['barbell-row', 3], ['romanian-deadlift', 2], ['lateral-raise', 2], ['db-curl', 2]]],
      ['Full body B', [['deadlift', 2, STRENGTH], ['overhead-press', 3], ['pull-up', 3], ['incline-db-press', 3], ['walking-lunge', 2], ['skull-crusher', 2]]],
      ['Full body C', [['front-squat', 3], ['incline-bench-press', 3], ['db-row', 3], ['single-leg-rdl', 2], ['hammer-curl', 2], ['db-calf-raise', 3]]],
    ],
  },
]

/** The plan as the person's own: reps from the usual ranges, gentler from 60. */
export function toPlan(p: ReadyPlan): Plan {
  return {
    name: p.name,
    hardWeeks: 4,
    ...(p.focus && { priorities: { ...p.focus } }),
    days: p.days.map(([name, items], i) => ({
      dayIndex: i,
      name,
      exercises: items.map(([id, sets, reps]) => {
        const [repMin, repMax] = reps ?? repRange(exerciseById.get(id)!, !!p.older)
        return { exerciseId: id, sets, repMin, repMax }
      }),
    })),
  }
}

/** Where a person trains decides which plans they can do. */
const CAN_USE: Record<Where, ReadonlySet<Where>> = {
  gym: new Set<Where>(['gym', 'home', 'none']),
  home: new Set<Where>(['home', 'none']),
  none: new Set<Where>(['none']),
}

export const fits = (p: ReadyPlan, where: Where) => CAN_USE[where].has(p.kit)

export interface PlanAnswers {
  days: number
  experience: Experience
  where: Where
  age?: number | null
}

export interface BestPlan {
  plan: ReadyPlan
  reasons: string[]
}

const LEVEL: Record<Experience, string> = {
  beginner: 'It suits people new to lifting.',
  intermediate: 'It suits people who lift 1 to 3 years.',
  advanced: 'It suits people who lift more than 3 years.',
}

/** The plan that fits the answers best, and why. Only plans for the
 * person's level and kit count, unless none fits. Focus plans are for a
 * choice, not a default. From 60, the plan made for that age comes first. */
export function bestPlan(a: PlanAnswers): BestPlan {
  const older = !!a.age && a.age >= OLDER_AGE
  const days = older ? Math.min(a.days, 3) : a.days
  const usable = READY_PLANS.filter((p) => fits(p, a.where) && (older || !p.older))
  const forLevel = usable.filter((p) => p.levels.includes(a.experience))
  const score = (p: ReadyPlan) =>
    Math.max(0, 4 - Math.abs(p.days.length - days)) + (p.kit === a.where ? 1 : 0) - (p.focus ? 2 : 0) + (older && p.older ? 10 : 0)
  let best = (forLevel.length ? forLevel : usable)[0]
  for (const p of forLevel.length ? forLevel : usable) if (score(p) > score(best)) best = p

  const reasons: string[] = []
  if (older && best.older) reasons.push('It is made for people 60 and over.')
  if (older && a.days > 3) reasons.push('At 60 and over, 3 workouts a week help you recover.')
  const n = best.days.length
  if (n === a.days) reasons.push(`It has ${n} workouts a week, like your answer.`)
  else if (!(older && a.days > 3)) reasons.push(`It has ${n} workouts a week.`)
  if (best.levels.includes(a.experience)) reasons.push(LEVEL[a.experience])
  reasons.push('It fits where you train.', 'The app still sets your sets and weights each week.')
  return { plan: best, reasons }
}

const KIT_WORD = { gym: "Gym", home: "Home", none: "Anywhere" } as const;

/** Short facts shown as chips, like template page 10: days, where, who. */
export function readyChips(p: {
  days: unknown[];
  kit: keyof typeof KIT_WORD;
  levels: readonly string[];
}): string[] {
  const who =
    p.levels.length === 1
      ? {
          beginner: "New to it",
          intermediate: "Some years",
          advanced: "Seasoned",
        }[p.levels[0]]
      : undefined;
  return [`${p.days.length} days`, KIT_WORD[p.kit], ...(who ? [who] : [])];
}
