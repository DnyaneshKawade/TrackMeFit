// A suggested workout plan from the onboarding answers (spec T-041a): a
// split from workouts a week, exercises the person's equipment allows, and
// low starting sets that the weekly review raises. Pure function, no I/O.
// Nothing is saved: the person edits and saves it like any plan.

import { distributeSets, OLDER_AGE, startingSets, type Experience, type Muscle, type Priority } from '../engine/training'
import { exerciseById, MUSCLE_NAMES, type Equipment as Kit } from './exercises'
import { plainPriorities } from './priority'
import type { Plan, PlanDay } from './types'

export type Where = 'gym' | 'home' | 'none'

export interface StarterChoices {
  days: number
  experience: Experience
  where: Where
  /** Whole years; 60 and over gets gentler defaults (T-082l). */
  age?: number | null
  /** "Build my own block" (T-136): muscles to grow or keep, and one focus. */
  priorities?: Partial<Record<Muscle, Priority>>
  focus?: Muscle | null
}

export interface StarterPlan {
  plan: Plan
  reasons: string[]
}

const KIT: Record<Where, Set<Kit> | null> = {
  gym: null,
  home: new Set<Kit>(['dumbbell', 'bodyweight', 'kettlebell']),
  none: new Set<Kit>(['bodyweight']),
}

/** Exercises for each slot, best first; the person's equipment filters them.
 * Moves that train the muscle when stretched come early (T-082i). */
const SLOTS = {
  chest: ['bench-press', 'incline-db-press', 'db-bench-press', 'machine-chest-press', 'push-up', 'dips'],
  chestFly: ['cable-fly', 'pec-deck', 'db-fly'],
  pulldown: ['lat-pulldown', 'pull-up', 'close-grip-pulldown'],
  row: ['seated-cable-row', 'db-row', 'chest-supported-row', 'barbell-row', 'inverted-row'],
  squat: ['back-squat', 'leg-press', 'hack-squat', 'goblet-squat', 'bulgarian-split-squat', 'bodyweight-squat', 'reverse-lunge'],
  quadIso: ['leg-extension', 'walking-lunge', 'reverse-lunge'],
  hinge: ['romanian-deadlift', 'db-rdl', 'glute-bridge'],
  legCurl: ['seated-leg-curl', 'lying-leg-curl'],
  press: ['overhead-press', 'db-shoulder-press', 'machine-shoulder-press', 'pike-push-up'],
  lateral: ['lateral-raise', 'cable-lateral-raise', 'machine-lateral-raise'],
  rearDelt: ['face-pull', 'rear-delt-fly', 'db-rear-delt-raise'],
  biceps: ['db-curl', 'incline-db-curl', 'cable-curl', 'hammer-curl', 'barbell-curl'],
  triceps: ['overhead-triceps-extension', 'triceps-pushdown', 'db-overhead-extension', 'bench-dip'],
  calves: ['standing-calf-raise', 'seated-calf-raise', 'single-leg-calf-raise'],
  abs: ['cable-crunch', 'hanging-leg-raise', 'ab-wheel'],
  glutes: ['hip-thrust', 'db-hip-thrust', 'glute-bridge'],
} satisfies Record<string, string[]>

type Slot = keyof typeof SLOTS

/** Muscles a person can grow, keep or focus on when building a block (T-136). */
export const BUILD_MUSCLES = ['chest', 'back', 'sideDelts', 'rearDelts', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs'] as const
export type BuildMuscle = (typeof BUILD_MUSCLES)[number]

/** The extra exercise a focus muscle gets on its days. */
const FOCUS_SLOT: Record<BuildMuscle, Slot> = {
  chest: 'chestFly', back: 'row', sideDelts: 'lateral', rearDelts: 'rearDelt', biceps: 'biceps', triceps: 'triceps',
  quads: 'quadIso', hamstrings: 'legCurl', glutes: 'glutes', calves: 'calves', abs: 'abs',
}
/** A kept muscle loses its extra exercises, but a day keeps at least this many. */
const KEEP_DAY_LEAST = 3
/** A slot and which choice to use: 0 for the "A" day, 1 for the "B" day. */
type Pick = [Slot, 0 | 1]

const DAY: Record<string, Pick[]> = {
  'Full body A': [['squat', 0], ['chest', 0], ['row', 0], ['hinge', 0], ['lateral', 0], ['biceps', 0]],
  'Full body B': [['squat', 1], ['chest', 1], ['pulldown', 0], ['legCurl', 0], ['press', 0], ['triceps', 0]],
  'Upper A': [['chest', 0], ['row', 0], ['press', 0], ['pulldown', 0], ['biceps', 0], ['triceps', 0]],
  'Upper B': [['chest', 1], ['pulldown', 1], ['row', 1], ['lateral', 0], ['rearDelt', 0], ['biceps', 1]],
  'Lower A': [['squat', 0], ['hinge', 0], ['quadIso', 0], ['legCurl', 0], ['calves', 0], ['abs', 0]],
  'Lower B': [['squat', 1], ['hinge', 1], ['quadIso', 1], ['legCurl', 1], ['calves', 1], ['abs', 1]],
  'Push A': [['chest', 0], ['press', 0], ['chest', 1], ['lateral', 0], ['triceps', 0], ['chestFly', 0]],
  'Push B': [['chest', 1], ['press', 1], ['chestFly', 1], ['lateral', 1], ['triceps', 1]],
  'Pull A': [['pulldown', 0], ['row', 0], ['row', 1], ['rearDelt', 0], ['biceps', 0], ['biceps', 1]],
  'Pull B': [['pulldown', 1], ['row', 1], ['rearDelt', 1], ['biceps', 1], ['abs', 0]],
}

/** Each day: the template to use and the name the person sees. */
const SPLITS: Record<number, { name: string; days: [string, string][]; why: string }> = {
  2: { name: 'Full body, 2 days a week', days: [['Full body A', 'Full body A'], ['Full body B', 'Full body B']], why: 'With 2 workouts a week, each one trains the whole body.' },
  3: {
    name: 'Full body, 3 days a week',
    days: [['Full body A', 'Full body A'], ['Full body B', 'Full body B'], ['Full body A', 'Full body A again']],
    why: 'With 3 workouts a week, each one trains the whole body.',
  },
  4: {
    name: 'Upper and lower, 4 days a week',
    days: [['Upper A', 'Upper A'], ['Lower A', 'Lower A'], ['Upper B', 'Upper B'], ['Lower B', 'Lower B']],
    why: 'With 4 workouts a week, upper body and lower body take turns.',
  },
  5: {
    name: 'Upper, lower, push, pull, legs',
    days: [['Upper A', 'Upper'], ['Lower A', 'Lower'], ['Push A', 'Push'], ['Pull A', 'Pull'], ['Lower B', 'Legs']],
    why: 'The 5 days are upper, lower, push, pull and legs.',
  },
  6: {
    name: 'Push, pull, legs, 6 days a week',
    days: [['Push A', 'Push A'], ['Pull A', 'Pull A'], ['Lower A', 'Legs A'], ['Push B', 'Push B'], ['Pull B', 'Pull B'], ['Lower B', 'Legs B']],
    why: 'With 6 workouts a week, you do push, pull and legs twice.',
  },
}

/** Each exercise gets 2 to 4 sets: fewer is too little, more goes in another exercise. */
const MIN_SETS = 2

const NEED_BAR = new Set(['pull-up', 'dips', 'hanging-leg-raise'])
const MAX_SETS = 4
/** Main muscles start at 10 sets a week or more for lifters past the first
 * months (T-179; ACSM 2026, Pelland 2025). With only 2 exercises a week,
 * each may take 5 sets to reach it. */
const MAIN_MUSCLES = new Set<Muscle>(['chest', 'back', 'quads', 'hamstrings'])
const MAIN_START = 10
const MAIN_MAX_SETS = 5
/** From 60, we suggest 3 workouts a week (T-082l; Borde 2015), and allow
 * 4 when the person asks (T-180). */
const OLDER_PICK_DAYS = 3
const OLDER_MAX_DAYS = 4

/** Big lifts that suit lower reps (T-082l, 4.13). */
const BIG_LIFTS = new Set(['bench-press', 'incline-bench-press', 'back-squat', 'front-squat', 'deadlift', 'romanian-deadlift', 'barbell-row', 'overhead-press', 'leg-press', 'hack-squat'])
/** Muscles that suit high reps. */
const HIGH_REPS = new Set<Muscle>(['calves', 'forearms', 'abs'])

/** Starting rep range: big lifts 6-10, other compounds 8-12, one-joint
 * moves 10-15, calves, forearms and abs 10-20. Beginners and people 60 and
 * over do big lifts at 8-12. */
export function repRange(e: { id: string; primary: Muscle; isolation: boolean }, gentle = false): [number, number] {
  if (HIGH_REPS.has(e.primary)) return [10, 20]
  if (e.isolation) return [10, 15]
  return BIG_LIFTS.has(e.id) && !gentle ? [6, 10] : [8, 12]
}

export function suggestPlan(c: StarterChoices): StarterPlan {
  const reasons: string[] = []
  const older = !!c.age && c.age >= OLDER_AGE
  let days = c.days
  if (older && days > OLDER_MAX_DAYS) {
    days = OLDER_MAX_DAYS
    reasons.push('This plan has 4 workouts a week. At 60 and over, rest days help you recover.')
  } else if (older && days > OLDER_PICK_DAYS) {
    reasons.push('At 60 and over, we suggest 3 workouts a week. 4 is fine if you recover well.')
  } else if (days < 2) {
    days = 2
    reasons.push('This plan has 2 workouts a week. That is the fewest that build muscle.')
  } else if (days > 6) {
    days = 6
    reasons.push('This plan has 6 workouts a week. One rest day helps you recover.')
  }
  const split = SPLITS[days]
  reasons.push(split.why, 'Each muscle gets trained about twice a week.')

  const kit = KIT[c.where]
  const allowed = (id: string) => {
    const e = exerciseById.get(id)
    return !!e && (!kit || kit.has(e.equipment))
  }

  // Pick exercises: the A or B choice, skipping ones already in the day.
  const picked = split.days.map(([d]) => {
    const used = new Set<string>()
    for (const [slot, variant] of DAY[d]) {
      const options = SLOTS[slot].filter(allowed)
      const id = [options[variant], ...options].find((x) => x && !used.has(x))
      if (id) used.add(id)
    }
    return [...used]
  })

  const priorities = plainPriorities({ ...c.priorities, ...(c.focus && { [c.focus]: 'more' as const }) })
  const primary = (id: string) => exerciseById.get(id)!.primary

  // A focus muscle gets one more exercise on each day that trains it, or on
  // leg days for glutes, or on every day.
  const focusSlot = c.focus && FOCUS_SLOT[c.focus as BuildMuscle]
  if (c.focus && focusSlot) {
    const m = c.focus
    const target = [m, 'quads'].map((t) => picked.filter((ids) => ids.some((id) => primary(id) === t))).find((d) => d.length) ?? picked
    const options = SLOTS[focusSlot].filter(allowed)
    for (const ids of target) {
      const id = options.find((x) => !ids.includes(x))
      if (id) ids.push(id)
    }
    reasons.push(`${MUSCLE_NAMES[m]} is your focus. It gets an extra exercise and more sets.`)
  }

  // A kept muscle keeps only its first exercise of the week.
  const kept = (Object.keys(priorities) as Muscle[]).filter((m) => priorities[m] === 'keep')
  for (const m of kept) {
    let seen = false
    for (const ids of picked)
      for (let i = 0; i < ids.length; i++) {
        if (primary(ids[i]) !== m) continue
        if (!seen) seen = true
        else if (ids.length > KEEP_DAY_LEAST) ids.splice(i--, 1)
      }
  }
  if (kept.length) reasons.push(`On Keep: ${kept.map((m) => MUSCLE_NAMES[m]).join(', ')}. They get fewer sets, enough to hold the muscle.`)

  // Weekly sets per muscle, spread over the exercises that train it. A muscle
  // with one exercise a week gets half, as if it were trained twice.
  const slotsOf = new Map<Muscle, number>()
  for (const ids of picked)
    for (const id of ids) {
      const m = exerciseById.get(id)!.primary
      slotsOf.set(m, (slotsOf.get(m) ?? 0) + 1)
    }
  const setsLeft = new Map<Muscle, number[]>()
  const level = older ? 'beginner' : c.experience
  const mainStart = (m: Muscle) => level !== 'beginner' && MAIN_MUSCLES.has(m) && priorities[m] !== 'keep'
  for (const [m, n] of slotsOf) {
    const start = startingSets(m, level, priorities[m])
    setsLeft.set(m, distributeSets(mainStart(m) ? Math.max(start, MAIN_START) : start, Math.max(n, 2)))
  }
  const most = (m: Muscle) => (mainStart(m) ? MAIN_MAX_SETS : MAX_SETS)

  const beginner = c.experience === 'beginner'
  const planDays: PlanDay[] = picked.map((ids, i) => ({
    dayIndex: i,
    name: split.days[i][1],
    exercises: ids.map((id) => {
      const e = exerciseById.get(id)!
      const sets = Math.min(most(e.primary), Math.max(MIN_SETS, setsLeft.get(e.primary)!.shift() ?? MIN_SETS))
      const [repMin, repMax] = repRange(e, beginner || older)
      return { exerciseId: id, sets, repMin, repMax }
    }),
  }))

  reasons.push(
    beginner
      ? 'You are new to lifting, so sets start low. The weekly review adds sets when you recover well.'
      : older
        ? 'Sets start low. The weekly review adds sets when you recover well.'
        : 'Big muscles start at about 10 sets a week. The weekly review adds sets when you recover well.',
  )
  if (older)
    reasons.push(
      'At 60 and over, big lifts use 8 to 12 reps.',
      'Stop them at least 2 reps short of failure.',
      'Add a balance or carry move too, like a farmer’s walk.',
    )
  if (c.where === 'home') reasons.push('It uses dumbbells and body weight, for training at home.')
  if (c.where === 'none') reasons.push('It uses body weight only.')
  if (c.where !== 'gym' && picked.some((ids) => ids.some((id) => NEED_BAR.has(id)))) reasons.push('Some exercises need a bar, like pull-ups. Swap them if you have none.')
  if (picked.some((ids) => ids.some((id) => exerciseById.get(id)?.stretch)))
    reasons.push('Some moves work the muscle when it is stretched. That may help it grow a bit more.')
  reasons.push('Change any exercise, set or day before you save.')

  const plan: Plan = { name: split.name, days: planDays, hardWeeks: 4 }
  if (Object.keys(priorities).length) plan.priorities = priorities
  return { plan, reasons }
}
