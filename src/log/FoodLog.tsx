import { Suspense, lazy, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { InstallCard } from '../install/InstallCard'
import { WeeklyTip } from '../ask/WeeklyTip'
import { takeShortcut } from '../shortcuts'
import { withMine, type FoodFinder } from '../food/finder'
import { memoryCustomFoodStore, type CustomFood, type CustomFoodStore, type NewCustomFood } from '../food/custom'
import { remaining, type DietTarget, type MacroKey, type TargetStore, type TargetValues } from '../targets/types'
import { planTargetOffer, type PlanTargetOffer } from '../targets/planTargets'
import { localDate, MEAL_NAMES, MEALS, repeatEntry, shiftDate, totals, type LogEntry, type LogStore, type Meal, type NewLogEntry } from './types'
import { noAutoMealPlan, type DietPref, type GoalChoice } from '../profile/types'
import { mealChips, owner } from '../profile/chips'
import type { DietTag } from '../food/types'
import { savedOn, type MealPlanStore, type SavedMealPlan } from '../profile/mealPlanStore'
import { MISSED_BACK, missedDayName, missedDays, missedText } from './missedDays'
import { SyncNote } from '../sync/SyncNote'
import { useSync } from '../sync/useSync'
import { excludedTags, hasNonvegOff } from '../profile/dietRules'
import { dayExcluded, nonvegWeekday, vegDayReason, type DayChoice } from '../profile/nonvegDays'
import { EntryRow, MealSection, type EntryActions, type SameOffer } from './MealSection'
import { kindWeek, mealNow, weekStart, type KindWeek } from './week'
import { readWeekCount } from '../settings/weekCount'
import { goalWeight, type GoalWeight } from '../engine/goalWeight'
import { todayChecks, tomorrowPeek, type TodayChecks, type WorkoutToday } from '../engine/today'
import type { Sex, WeighIn } from '../engine/diet'
import { splitDay } from '../engine/daySplit'
import { winToShow, type Win } from '../engine/wins'
import type { PeriodCard } from '../engine/weekCard'
import { firstSteps, type FirstStepsDone } from '../engine/firstSteps'
import { markAlertsAsked } from '../settings/alerts'
import './log.css'
import { NextUpCard } from './NextUpCard'
import { WeekStory } from './WeekStory'
import { BalanceCard } from './BalanceCard'
import { readBalance, readBalanceNo, saveBalance, saveBalanceNo } from './balanceStore'
import { balancedKcal, balanceOffer } from '../engine/balance'
import { CountUp } from '../ui/CountUp'
import { nextUp } from '../engine/nextUp'
import { usualMeal } from '../engine/usualMeal'
import { useFeature } from '../features'
import { Skeleton } from '../ui/Skeleton'

// The food search loads when first opened, to keep the first load small.
const AddFood = lazy(() => import('./AddFood').then((m) => ({ default: m.AddFood })))
const TodayPlan = lazy(() => import('./TodayPlan'))
const PlanEditor = lazy(() => import('./PlanEditor'))
const TargetsForm = lazy(() => import('../targets/TargetsForm').then((m) => ({ default: m.TargetsForm })))
const noWeight = () => Promise.resolve(null)

/** The person's diet answers, for non-veg-free days and the meal plan. */
export interface DietAnswers {
  dietPref: DietPref | null
  foodRules: string[]
  allergies: string[]
  /** The usual day from signup, for a new meal plan (T-061). */
  currentDiet?: { counts: Record<string, number> } | null
  /** Health answers: some mean a doctor or coach should plan meals. */
  medical?: Record<string, boolean>
  /** For the chips on the meal plan (T-159). */
  goal?: GoalChoice | null
  /** For the lowest safe calories on rest days (T-047). */
  sex?: Sex | null
}

// "Make today a veg day" and "I’m eating non-veg today" are a per-device
// convenience for one date; storage may be off.
const choiceKey = (date: string) => `tmf:veg-day:${date}`
function readChoice(date: string): DayChoice {
  try {
    const v = localStorage.getItem(choiceKey(date))
    return v === 'veg' || v === 'nonveg' ? v : null
  } catch {
    return null
  }
}
function writeChoice(date: string, choice: DayChoice) {
  try {
    if (choice) localStorage.setItem(choiceKey(date), choice)
    else localStorage.removeItem(choiceKey(date))
  } catch {
    // Not kept; the choice still applies until the page reloads.
  }
}

// "Not now" on a weekly step hides it for the rest of the day, on this device.
const laterKey = (targetId: string, date: string) => `tmf:step-later:${targetId}:${date}`
function saidLater(targetId: string, date: string): boolean {
  try {
    return localStorage.getItem(laterKey(targetId, date)) === '1'
  } catch {
    return false
  }
}
function sayLater(targetId: string, date: string) {
  try {
    localStorage.setItem(laterKey(targetId, date), '1')
  } catch {
    // Not kept; it is hidden until the page reloads.
  }
}

/** Wins and week cards already shown on this phone, and the day the last
 * one was (T-148, T-149). */
interface Seen {
  ids: string[]
  day: string
}
const winsKey = (userId: string) => `tmf:wins:${userId}`
const cardsKey = (userId: string) => `tmf:cards:${userId}`
const welcomeKey = (userId: string) => `tmf:welcome:${userId}`
const firstStepsKey = (userId: string) => `tmf:first-steps:${userId}`
function stepsHidden(userId: string) {
  try {
    return localStorage.getItem(firstStepsKey(userId)) === 'hide'
  } catch {
    return false
  }
}
function readSeen(key: string): Seen {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null') as Seen | null
    return v && Array.isArray(v.ids) ? v : { ids: [], day: '' }
  } catch {
    return { ids: [], day: '' }
  }
}
function markSeen(key: string, id: string, day: string) {
  const seen = readSeen(key)
  try {
    localStorage.setItem(key, JSON.stringify({ ids: [...seen.ids, id].slice(-200), day }))
  } catch {
    // Not kept; it shows again after a reload.
  }
}

/** A weekly calorie step the person can take (T-067a), or a reason to stay
 * at this level for now (T-067d). */
export interface StepOffer {
  values: TargetValues
  message: string
  hold?: boolean
  /** Stuck at the lowest safe level: things to check (T-083). */
  checks?: string[]
  /** An optional 2-week break at the burn level. */
  breakValues?: TargetValues
  /** Stuck: eat a little more, or stop the diet (T-047). */
  stallChoices?: { kind: 'ease' | 'end'; values: TargetValues; reason: string }[]
}

/** How far back "Copy from" looks for the last day with food. */
const LOOK_BACK_DAYS = 30

function dayLabel(date: string, today: string): string {
  if (date === today) return 'Today'
  if (date === shiftDate(today, -1)) return 'Yesterday'
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function FoodLog({
  store,
  loadFoods,
  foods: foodStore,
  targets,
  userId,
  diet,
  mealPlans,
  latestWeight = noWeight,
  nextStep,
  wins,
  goalKg = null,
  weighIns,
  onGoal,
  onWorkout,
  onWeigh,
  training,
  trainedDays,
  periodCards,
  welcome,
  firstStepsDone,
  alertAsk,
  turnOnAlerts,
  name,
  hour = new Date().getHours(),
  today = localDate(),
}: {
  store: LogStore
  /** Food search: the database, or the bundled list as a backup. */
  loadFoods: () => Promise<FoodFinder>
  /** The person's own foods and recipes. */
  foods?: CustomFoodStore
  targets?: TargetStore
  userId?: string
  diet?: DietAnswers
  mealPlans?: MealPlanStore | null
  /** The latest weight, for a new meal plan; null when none is logged. */
  latestWeight?: () => Promise<number | null>
  /** The next weekly calorie step for the current target, if one is due. */
  nextStep?: (target: DietTarget) => Promise<StepOffer | null>
  /** Small wins earned now, bigger ones first (T-148). */
  wins?: () => Promise<Win[]>
  /** The goal weight, for the goal strip (T-154). */
  goalKg?: number | null
  weighIns?: () => Promise<WeighIn[]>
  /** Opens the Progress tab. */
  onGoal?: () => void
  /** Opens Workouts, from the Next up card (T-267). */
  onWorkout?: () => void
  /** Opens Progress to weigh in, from the Next up card (T-267). */
  onWeigh?: () => void
  /** Today's workout and tomorrow's plan day, for the checklist (T-156). */
  training?: () => Promise<{ workout: WorkoutToday; tomorrow: string | null }>
  /** Workout days and planned rest days (skipped on purpose), for the kind week count (T-141). */
  trainedDays?: (from: string, to: string) => Promise<{ done: string[]; rested: string[] }>
  /** "Your month" and "Your week" cards for the last month and week (T-149). */
  periodCards?: () => Promise<PeriodCard[]>
  /** A kind note after quiet days, or a comeback win (T-151). */
  welcome?: () => Promise<Win | null>
  /** Which first steps are done, for the "First steps" card (T-146). */
  firstStepsDone?: () => Promise<FirstStepsDone>
  /** Whether to ask about phone alerts now (T-163). */
  alertAsk?: () => Promise<boolean>
  /** Turns every alert on; gives a reason when it can't. */
  turnOnAlerts?: () => Promise<string | null>
  /** The person's name, for "Riya’s meal plan" (T-159). */
  name?: string
  /** The hour now, for the evening peek at tomorrow. */
  hour?: number
  today?: string
}) {
  const alertsOn = useFeature('phone alerts')
  const [date, setDate] = useState(today)
  const [entries, setEntries] = useState<LogEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  // The last removed entry, so a slip of the finger can be undone (T-054e).
  const [removed, setRemoved] = useState<LogEntry | null>(null)
  const [adding, setAdding] = useState<Meal | null>(null)
  const [index, setIndex] = useState<FoodFinder | null>(null)
  const [target, setTarget] = useState<DietTarget | null | undefined>(undefined)
  const [editingTargets, setEditingTargets] = useState(false)
  const [recent, setRecent] = useState<LogEntry[] | null>(null)
  const [myFoods, setMyFoods] = useState<CustomFood[] | null>(null)
  const [fallbackFoods] = useState(() => memoryCustomFoodStore())
  const custom = foodStore ?? fallbackFoods
  const allFoods = useMemo(() => (index ? withMine(index, myFoods ?? []) : null), [index, myFoods])
  const [saved, setSaved] = useState<SavedMealPlan | null>(null)
  // A past day shows the plan in use then (T-202); undefined while loading.
  const [pastPlan, setPastPlan] = useState<SavedMealPlan | null | undefined>(undefined)
  const pastDay = date < today && !!mealPlans?.forDate
  const [planning, setPlanning] = useState(false)
  const [choice, setChoice] = useState<DayChoice>(() => readChoice(date))
  const [offer, setOffer] = useState<StepOffer | null>(null)
  // The saved meal plan's totals, offered as targets (T-200).
  const [planOffer, setPlanOffer] = useState<PlanTargetOffer | null>(null)
  // Entries waiting on the phone to sync (T-027).
  const sync = store.sync
  const { pending } = useSync(sync)
  useEffect(() => setChoice(readChoice(date)), [date])
  const eatsNonveg = !!diet && hasNonvegOff(diet.dietPref)
  const weekday = eatsNonveg ? nonvegWeekday(date, diet!.foodRules) : null
  const vegReason = eatsNonveg ? vegDayReason(date, diet!.foodRules, choice) : null
  const vegWhy = vegReason === null ? null : weekday && choice !== 'veg' ? `${weekday} is your non-veg-free day` : 'You made today a veg day'
  const excluded = useMemo(
    () => dayExcluded(diet ? excludedTags(diet.dietPref, diet.foodRules, diet.allergies) : new Set(), vegReason !== null),
    [diet, vegReason],
  )
  const dietExcluded = useMemo(() => (diet ? excludedTags(diet.dietPref, diet.foodRules, diet.allergies) : new Set<DietTag>()), [diet])
  const nonvegNote = vegWhy ? `${vegWhy}. ${excluded.has('dairy') ? 'Dal or soya' : 'Paneer, dal or soya'} would fit instead. It’s your choice.` : null

  useEffect(() => {
    if (!mealPlans) return
    let live = true
    // The plan is a convenience: if it can't load, the log still works.
    mealPlans.latest().then(
      (p) => live && setSaved(p),
      () => live && setSaved(null),
    )
    return () => {
      live = false
    }
  }, [mealPlans])

  useEffect(() => {
    if (!pastDay) return
    let live = true
    setPastPlan(undefined)
    mealPlans!.forDate!(date).then(
      (p) => live && setPastPlan(p),
      () => live && setPastPlan(null),
    )
    return () => {
      live = false
    }
  }, [pastDay, mealPlans, date, saved?.id])
  const shownPlan = pastDay ? (pastPlan ?? null) : saved

  // Plan days with nothing logged, for a quick catch-up (T-203). One read.
  const [logged, setLogged] = useState<Set<string> | null>(null)
  const [missedHidden, setMissedHidden] = useState(() => {
    try {
      return localStorage.getItem('tmf.missedHidden') === today
    } catch {
      return false
    }
  })
  useEffect(() => {
    if (!saved || !store.listRange || missedHidden || date !== today) return
    let live = true
    store.listRange(shiftDate(today, -MISSED_BACK), shiftDate(today, -1)).then(
      (list) => live && setLogged(new Set(list.map((e) => e.loggedOn))),
      () => live && setLogged(null),
    )
    return () => {
      live = false
    }
  }, [store, saved, today, missedHidden, date])
  const missed = saved && logged && !missedHidden ? missedDays(today, savedOn(saved.createdAt), logged) : []
  const hideMissed = () => {
    setMissedHidden(true)
    try {
      localStorage.setItem('tmf.missedHidden', today)
    } catch {
      // Hidden until the page reloads.
    }
  }

  const choose = (next: DayChoice) => {
    writeChoice(date, next)
    setChoice(next)
  }

  useEffect(() => {
    if (!targets) return
    let live = true
    setTarget(undefined)
    targets.forDate(date).then(
      (t) => live && setTarget(t),
      () => live && setTarget(null),
    )
    return () => {
      live = false
    }
  }, [targets, date])

  useEffect(() => {
    setOffer(null)
    if (!nextStep || !target || date !== today || saidLater(target.id, today)) return
    let live = true
    // A convenience: if it can't be worked out, nothing is offered.
    nextStep(target).then(
      (o) => live && setOffer(o),
      () => {},
    )
    return () => {
      live = false
    }
  }, [nextStep, target, date, today])

  // One small win a day at most, on today's page (T-148). It checks again
  // when today's first food is logged, for the first-meal win.
  const [win, setWin] = useState<Win | null>(null)
  const loggedToday = date === today && !!entries?.length
  useEffect(() => {
    setWin(null)
    if (!wins || !userId || date !== today) return
    const seen = readSeen(winsKey(userId))
    if (seen.day === today) return
    let live = true
    // A convenience: if it can't be worked out, nothing shows.
    wins().then(
      (list) => live && setWin(winToShow(list, new Set(seen.ids))),
      () => {},
    )
    return () => {
      live = false
    }
  }, [wins, userId, date, today, loggedToday])
  // "Your week" or "Your month": the first one not seen, at most one a day (T-149).
  const [card, setCard] = useState<PeriodCard | null>(null)
  useEffect(() => {
    setCard(null)
    if (!periodCards || !userId || date !== today) return
    const seen = readSeen(cardsKey(userId))
    if (seen.day === today) return
    let live = true
    periodCards().then(
      (list) => live && setCard(list.find((c) => !seen.ids.includes(c.id)) ?? null),
      () => {},
    )
    return () => {
      live = false
    }
  }, [periodCards, userId, date, today])
  // Welcome back (T-151): each note once. It checks again when today's first
  // food is logged, so the comeback win shows right away.
  const [hello, setHello] = useState<Win | null>(null)
  useEffect(() => {
    setHello(null)
    if (!welcome || !userId || date !== today) return
    const seen = readSeen(welcomeKey(userId))
    let live = true
    welcome().then(
      (w) => live && setHello(w && !seen.ids.includes(w.id) ? w : null),
      () => {},
    )
    return () => {
      live = false
    }
  }, [welcome, userId, date, today, loggedToday])
  // "First steps: 2 of 5 done" until all are done or it is hidden (T-146).
  const [steps, setSteps] = useState<FirstStepsDone | null>(null)
  useEffect(() => {
    setSteps(null)
    if (!firstStepsDone || !userId || date !== today || stepsHidden(userId)) return
    let live = true
    firstStepsDone().then(
      (d) => live && setSteps(d),
      () => {},
    )
    return () => {
      live = false
    }
  }, [firstStepsDone, userId, date, today, loggedToday])
  const hideSteps = () => {
    try {
      if (userId) localStorage.setItem(firstStepsKey(userId), 'hide')
    } catch {
      // Not kept; it shows again after a reload.
    }
    setSteps(null)
  }
  const stepList = steps && firstSteps({ ...steps, plan: !!target || !!saved })
  // Ask once about phone alerts, after a few days of use (T-163).
  const [askAlerts, setAskAlerts] = useState(false)
  const [alertNote, setAlertNote] = useState<string | null>(null)
  useEffect(() => {
    setAskAlerts(false)
    if (!alertAsk || !userId || date !== today) return
    let live = true
    alertAsk().then(
      (yes) => live && setAskAlerts(yes),
      () => {},
    )
    return () => {
      live = false
    }
  }, [alertAsk, userId, date, today])
  const alertsDone = () => {
    if (userId) markAlertsAsked(userId)
    setAskAlerts(false)
  }
  const alertsYes = async () => {
    const why = turnOnAlerts ? await turnOnAlerts().catch(() => 'Couldn’t save. Check your connection and try again.') : null
    if (why) setAlertNote(why)
    else alertsDone()
  }
  const helloOk = () => {
    if (hello && userId) markSeen(welcomeKey(userId), hello.id, today)
    setHello(null)
  }
  const cardOk = () => {
    if (card && userId) markSeen(cardsKey(userId), card.id, today)
    setCard(null)
  }
  const winOk = () => {
    if (win && userId) markSeen(winsKey(userId), win.id, today)
    setWin(null)
  }
  // Messages, most important first (T-162). Today shows only the first; the
  // bell holds them all.
  const messages: { key: string; node: ReactNode }[] = []
  if (hello)
    messages.push({
      key: 'hello',
      node: (
        <p className="info win" role="status" aria-label="Welcome back">
          {hello.message} <button className="link" onClick={helloOk}>OK</button>
        </p>
      ),
    })
  if (win)
    messages.push({
      key: 'win',
      node: (
        <p className="info win" role="status" aria-label="Small win">
          {win.message} <button className="link" onClick={winOk}>OK</button>
        </p>
      ),
    })
  if (card)
    messages.push({
      key: 'card',
      node: (
        <WeekStory card={card} onDone={cardOk} />
      ),
    })
  if (askAlerts && alertsOn)
    messages.push({
      key: 'alerts',
      node: (
        <section className="info" aria-label="Phone alerts">
          <p>Want reminders on your phone? We send a food reminder, your weekly check and coach messages.</p>
          <p className="muted">Two a day at most. Never at night. You can change this in Me.</p>
          {alertNote && <p role="alert">{alertNote}</p>}
          <button className="link" onClick={() => void alertsYes()}>Yes, turn on</button>{' '}
          <button className="link" onClick={alertsDone}>Not now</button>
        </section>
      ),
    })
  if (stepList && !stepList.finished)
    messages.push({
      key: 'steps',
      node: (
        <section className="info first-steps" aria-label="First steps">
          <h3>First steps: {stepList.count} of 5 done</h3>
          <ul>
            {stepList.items.map((i) => (
              <li key={i.label} className={i.done ? 'done' : undefined}>
                {i.done ? '✓ ' : ''}
                {i.label}
              </li>
            ))}
          </ul>
          <button className="link" onClick={hideSteps}>Hide</button>
        </section>
      ),
    })
  const [bellOpen, setBellOpen] = useState(false)
  // More on training days, less on rest days, when the person turned it on (T-047).
  const byCoach = !!userId && !!target && target.setBy !== userId
  const split = target?.trainingDays?.length ? splitDay(target, date, target.trainingDays, diet?.sex ?? 'female', byCoach) : null
  const splitTarget = split && split.kind !== 'same' ? { ...target!, ...split.values } : null
  // A big day balanced over the next two, when the person said yes (T-269).
  const [balance, setBalance] = useState(() => readBalance(userId))
  const [balanceNo, setBalanceNo] = useState(() => readBalanceNo(userId))
  const balancedTo = splitTarget ?? target
  const dayTarget = balancedTo && balance ? { ...balancedTo, kcal: balancedKcal(balancedTo.kcal, date, balance) } : splitTarget
  // What is left today, for "What fits now" (T-190). Only for today.
  const leftNow = useMemo(() => {
    const t = dayTarget ?? target
    if (!t || date !== today || entries === null) return null
    const eaten = totals(entries)
    return { kcal: t.kcal - eaten.kcal, proteinG: t.proteinG - eaten.proteinG }
  }, [dayTarget?.kcal, dayTarget?.proteinG, target, date, today, entries]) // eslint-disable-line react-hooks/exhaustive-deps

  // A new target keeps the person's training days (T-047).
  const keepDays = (v: TargetValues): TargetValues => (target?.trainingDays?.length ? { ...v, trainingDays: target.trainingDays } : v)
  const takeStep = async () => {
    if (!offer) return
    const saved = await targets!.save(keepDays(offer.values), today, 'suggested')
    setOffer(null)
    setTarget(saved)
  }
  const takeBreak = async () => {
    if (!offer?.breakValues) return
    const saved = await targets!.save(keepDays(offer.breakValues), today, 'suggested')
    setOffer(null)
    setTarget(saved)
  }
  // Their own choice, so the weekly steps stop (T-047).
  const takeChoice = async (v: TargetValues) => {
    const saved = await targets!.save(keepDays(v), today, 'manual')
    setOffer(null)
    setTarget(saved)
  }
  const stepLater = () => {
    if (target) sayLater(target.id, today)
    setOffer(null)
  }
  // Staying for now: the next check is a week away.
  const holdOk = () => {
    if (target) for (let d = 0; d < 7; d++) sayLater(target.id, shiftDate(today, d))
    setOffer(null)
  }

  // The person's own choice, so it is kept as set by hand (T-200).
  const takePlanTargets = async () => {
    if (!planOffer) return
    const saved = await targets!.save(keepDays(planOffer.values), today, 'manual')
    setPlanOffer(null)
    setTarget(saved)
  }

  const saveTargets = async (v: TargetValues) => {
    const saved = await targets!.save(v, today)
    if (date >= today) setTarget(saved)
    setEditingTargets(false)
  }

  const load = useCallback(async () => {
    setError(null)
    setRemoved(null)
    try {
      setEntries(await store.listDay(date))
    } catch {
      setEntries([])
      setError('Couldn’t load this day. Check your connection.')
    }
  }, [store, date])

  useEffect(() => {
    setEntries(null)
    void load()
  }, [load])

  // The last earlier day with food, to copy a meal from in one tap (T-160).
  // Looks back up to 30 days in one read. Optional: no offer if it fails.
  const [before, setBefore] = useState<{ day: string; entries: LogEntry[] } | null>(null)
  const [yesterdayKcal, setYesterdayKcal] = useState(0)
  useEffect(() => {
    let live = true
    setBefore(null)
    const read = store.listRange ? store.listRange(shiftDate(date, -LOOK_BACK_DAYS), shiftDate(date, -1)) : store.listDay(shiftDate(date, -1))
    read.then(
      (es) => {
        const day = es.reduce<string | null>((last, e) => (last === null || e.loggedOn > last ? e.loggedOn : last), null)
        if (live && day) setBefore({ day, entries: es.filter((e) => e.loggedOn === day) })
        const yesterday = shiftDate(date, -1)
        if (live) setYesterdayKcal(es.filter((e) => e.loggedOn === yesterday).reduce((n, e) => n + e.kcal, 0))
      },
      () => {},
    )
    return () => {
      live = false
    }
  }, [store, date])

  // Weigh-ins, for the goal strip (T-154) and today's weigh-in tick (T-156).
  // Optional: without them there is no strip and no tick.
  const [weights, setWeights] = useState<WeighIn[] | null>(null)
  useEffect(() => {
    if (!weighIns) return
    let live = true
    weighIns().then(
      (list) => live && setWeights(list),
      () => {},
    )
    return () => {
      live = false
    }
  }, [weighIns])
  const goal = useMemo(() => (weights && goalKg ? goalWeight(weights, goalKg) : null), [weights, goalKg])

  // Today's workout and tomorrow's plan day (T-156). Optional too.
  const [trained, setTrained] = useState<{ workout: WorkoutToday; tomorrow: string | null } | null>(null)
  useEffect(() => {
    if (!training) return
    let live = true
    training().then(
      (t) => live && setTrained(t),
      () => {},
    )
    return () => {
      live = false
    }
  }, [training])

  // Days logged earlier this week, for the kind weekly count. Optional: no count if it fails.
  const [earlier, setEarlier] = useState<string[] | null>(null)
  useEffect(() => {
    const from = weekStart(today)
    if (!store.listRange || from >= today) return setEarlier([])
    store.listRange(from, shiftDate(today, -1)).then((es) => setEarlier(es.map((e) => e.loggedOn)), () => setEarlier(null))
  }, [store, today])
  // The first day with food ever, so days before someone joined are not rest days.
  const [firstDay, setFirstDay] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    if (!store.firstLoggedOn) return
    store.firstLoggedOn().then(setFirstDay, () => setFirstDay(undefined))
  }, [store, today])
  // Workouts and planned rest days count too (T-141). Without them, food alone counts.
  const [weekTraining, setWeekTraining] = useState<{ done: string[]; rested: string[] } | null>(null)
  useEffect(() => {
    if (!trainedDays) return
    let live = true
    trainedDays(weekStart(today), today).then(
      (t) => live && setWeekTraining(t),
      () => {},
    )
    return () => {
      live = false
    }
  }, [trainedDays, today])
  const [showWeek] = useState(() => readWeekCount() === 'show')
  // Recent food for the usual meals on Next up (T-267): one read, today only.
  useEffect(() => {
    if (date !== today || recent) return
    store.recent().then(setRecent, () => setRecent([]))
  }, [date, today]) // eslint-disable-line react-hooks/exhaustive-deps
  const usuals = useMemo(() => {
    const out: Partial<Record<Meal, LogEntry[]>> = {}
    if (!recent || date !== today) return out
    for (const m of ['breakfast', 'lunch', 'dinner'] as const) {
      const u = usualMeal(recent, m, today, MEAL_NAMES[m])
      if (u) out[m] = u.entries
    }
    return out
  }, [recent, date, today])

  /** Loads food search, recent foods and the person's own foods. */
  const prepareSearch = () => {
    if (!index) void loadFoods().then(setIndex)
    // Offers are a convenience: if they can't load, search still works.
    setRecent(null)
    store.recent().then(setRecent, () => setRecent([]))
    if (!myFoods) custom.list().then(setMyFoods, () => setMyFoods([]))
  }
  const openAdd = (meal: Meal) => {
    setAdding(meal)
    prepareSearch()
  }
  // App icon shortcuts (T-214): open Add food.
  useEffect(() => {
    if (takeShortcut('add-food')) openAdd(mealNow(new Date()))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const add = async (entry: NewLogEntry) => {
    const saved = await store.add(entry)
    if (saved.loggedOn === date) setEntries((list) => [...(list ?? []), saved])
    setAdding(null)
  }

  // A meal typed in one line (T-190): saved one by one, in order, so a lost
  // connection keeps the foods saved so far.
  const addMany = async (list: NewLogEntry[]) => {
    for (const entry of list) {
      const saved = await store.add(entry)
      if (saved.loggedOn === date) setEntries((l) => [...(l ?? []), saved])
    }
    setAdding(null)
  }

  const createFood = async (food: NewCustomFood) => {
    const saved = await custom.add(food)
    setMyFoods((list) => [saved, ...(list ?? [])])
    return saved
  }

  const removeFood = async (id: string) => {
    await custom.remove(id)
    setMyFoods((list) => (list ?? []).filter((f) => f.id !== id))
  }

  const shareFood = async (id: string, on: boolean) => {
    await custom.share!(id, on)
    setMyFoods((list) => (list ?? []).map((f) => (f.id === id ? { ...f, share: on ? 'waiting' : 'private' } : f)))
  }

  // Ticking the meal plan (T-060): log or remove entries one by one, in order,
  // so a lost connection leaves the day as far as it got.
  const tick = async (add: NewLogEntry[], removeIds: string[]) => {
    try {
      for (const id of removeIds) {
        await store.remove(id)
        setEntries((list) => (list ?? []).filter((e) => e.id !== id))
      }
      for (const entry of add) {
        const saved = await store.add(entry)
        setEntries((list) => [...(list ?? []), saved])
      }
    } catch {
      setError('Couldn’t update the plan ticks. Try again.')
    }
  }

  const remove = async (id: string) => {
    try {
      await store.remove(id)
      setRemoved((entries ?? []).find((e) => e.id === id) ?? null)
      setEntries((list) => (list ?? []).filter((e) => e.id !== id))
    } catch {
      setError('Couldn’t remove that. Try again.')
    }
  }
  // Undo puts back the same food, amount and meal as a new entry.
  const undoRemove = async () => {
    if (!removed) return
    const again: Partial<LogEntry> = { ...removed }
    delete again.id
    setRemoved(null)
    try {
      const saved = await store.add(again as NewLogEntry)
      if (saved.loggedOn === date) setEntries((list) => [...(list ?? []), saved])
    } catch {
      setError('Couldn’t put that back. Try again.')
    }
  }

  // Change a logged food (T-134): a new amount is saved as a new entry in its
  // place, so it also works while offline.
  const changeAmount = async (e: LogEntry, grams: number) => {
    if (!e.grams) return
    const f = grams / e.grams
    const next: NewLogEntry = { ...repeatEntry(e, e.meal, e.loggedOn), grams, kcal: Math.round(e.kcal * f), proteinG: round1(e.proteinG * f), carbG: round1(e.carbG * f), fatG: round1(e.fatG * f) }
    try {
      const saved = await store.add(next)
      await store.remove(e.id)
      setEntries((list) => (list ?? []).map((x) => (x.id === e.id ? saved : x)))
    } catch {
      setError('Couldn’t change that. Try again.')
    }
  }
  const copyTo = async (e: LogEntry, meal: Meal) => {
    try {
      const saved = await store.add(repeatEntry(e, meal, e.loggedOn))
      setEntries((list) => [...(list ?? []), saved])
    } catch {
      setError('Couldn’t copy that. Try again.')
    }
  }
  const actionsFor = (e: LogEntry): EntryActions => ({ onAmount: (g) => changeAmount(e, g), onCopy: (m) => copyTo(e, m) })

  // "Copy from" (T-160): the last day's food for a meal, added one by one, so
  // a lost connection keeps what was saved. Not on a meal plan day: the plan's
  // tick boxes do the same (DK, 25 Oct 2026).
  const beforeByMeal = useMemo(() => {
    const by = new Map<Meal, LogEntry[]>()
    for (const e of before?.entries ?? []) by.set(e.meal, [...(by.get(e.meal) ?? []), e])
    return by
  }, [before])
  const sameFor = (meal: Meal): SameOffer | undefined => {
    const foods = beforeByMeal.get(meal)
    if (!foods || !before) return undefined
    const from = dayLabel(before.day, today)
    return {
      label: `Copy from ${from === 'Yesterday' ? 'yesterday' : from}`,
      foods,
      onCopy: async () => {
        try {
          for (const e of foods) {
            const saved = await store.add(repeatEntry(e, meal, date))
            setEntries((list) => [...(list ?? []), saved])
          }
        } catch {
          setError('Couldn’t add all of that. Try again.')
        }
      },
    }
  }

  if (editingTargets) {
    return (
      <main className="log">
        <Suspense fallback={<Skeleton cards={1} lines={1} />}>
          <TargetsForm initial={target ?? null} fromPlan={saved?.plan.totals ?? null} onSave={saveTargets} onCancel={() => setEditingTargets(false)} />
        </Suspense>
      </main>
    )
  }

  if (planning && mealPlans) {
    return (
      <main className="log">
        <Suspense fallback={<Skeleton cards={1} lines={1} />}>
          <PlanEditor
            saved={saved}
            targets={target ? { kcal: target.kcal, proteinG: target.proteinG, carbG: target.carbG, fatG: target.fatG } : null}
            excluded={dietExcluded}
            blocked={!!diet?.medical && noAutoMealPlan(diet.medical)}
            counts={diet?.currentDiet?.counts ?? {}}
            loadWeight={latestWeight}
            search={{ index: allFoods, recent, myFoods: myFoods ?? [], prepare: prepareSearch, onCreate: createFood, onRemoveFood: removeFood }}
            onSave={async (plan, picks) => {
              setSaved(await mealPlans.save(plan, picks))
              setPlanning(false)
              if (targets) setPlanOffer(planTargetOffer(plan.totals, target ?? null))
            }}
            onDelete={
              mealPlans.remove
                ? async () => {
                    await mealPlans.remove!()
                    setSaved(null)
                    setPlanning(false)
                  }
                : undefined
            }
            history={mealPlans.history ? () => mealPlans.history!() : undefined}
            onClose={() => setPlanning(false)}
          />
        </Suspense>
      </main>
    )
  }

  if (adding) {
    return (
      <main className="log">
        <Suspense fallback={<Skeleton cards={1} lines={1} />}>
          <AddFood
            fullScreen
            meal={adding}
            date={date}
            index={allFoods}
            recent={recent}
            myFoods={myFoods ?? []}
            onAdd={add}
            onCreate={createFood}
            onRemoveFood={removeFood}
            onShareFood={custom.share && shareFood}
            onClose={() => setAdding(null)}
            nonvegOff={nonvegNote}
            onAddMany={addMany}
            left={leftNow}
            excluded={excluded}
            dayEntries={entries}
          />
        </Suspense>
      </main>
    )
  }

  const day = totals(entries ?? [])
  const isToday = date === today && entries !== null
  const checks = isToday
    ? todayChecks({
        mealsLogged: (['breakfast', 'lunch', 'dinner'] as const).filter((m) => entries.some((e) => e.meal === m)).length,
        kcal: day.kcal,
        targetKcal: (dayTarget ?? target)?.kcal ?? null,
        workout: trained?.workout ?? null,
        weighedIn: !!weights?.some((w) => w.date === today),
      })
    : null
  const breakfast = saved?.plan.meals.find((m) => m.name === 'Breakfast')?.items.slice(0, 2).map((i) => i.name).join(', ') || null
  const next = isToday
    ? nextUp({
        hour,
        logged: new Set(entries.map((e) => e.meal)),
        usual: Object.fromEntries(Object.entries(usuals).map(([m, list]) => [m, list!.slice(0, 3).map((e) => e.foodName).join(', ')])),
        workout: trained?.workout ?? null,
        workoutName: null,
        weighedIn: !!weights?.some((w) => w.date === today),
        weighs: !!weights?.some((w) => w.date >= shiftDate(today, -14)),
      })
    : null
  const logUsual = async (meal: Meal) => {
    try {
      for (const e of usuals[meal] ?? []) {
        const saved = await store.add(repeatEntry(e, meal, date))
        setEntries((list) => [...(list ?? []), saved])
      }
    } catch {
      setError('Couldn’t add all of that. Try again.')
    }
  }
  const peek = isToday ? tomorrowPeek({ hour, workout: trained?.tomorrow ?? null, breakfast }) : null
  const weekActive = showWeek && earlier && date === today && entries ? new Set([...earlier, ...(entries.length ? [today] : []), ...(weekTraining?.done ?? [])]) : null
  // Started on the earliest of the first food day and this week's active days; today if nothing yet.
  const since = firstDay === undefined ? undefined : [firstDay ?? today, ...(weekActive ?? [])].reduce((a, d) => (d < a ? d : a))
  const week = weekActive ? kindWeek(today, weekActive, new Set(weekTraining?.rested), since) : null
  const plainMeals = MEALS.map((meal) => {
    const items = (entries ?? []).filter((e) => e.meal === meal)
    return (
      <MealSection key={meal} meal={meal} entries={items} onAdd={() => openAdd(meal)} same={saved ? undefined : sameFor(meal)}>
        {items.map((e) => (
          <EntryRow key={e.id} entry={e} pending={pending.has(e.id)} onRemove={() => void remove(e.id)} actions={actionsFor(e)} />
        ))}
      </MealSection>
    )
  })
  return (
    <main className="log">
      <nav className="day-nav">
        <button aria-label="Previous day" onClick={() => setDate(shiftDate(date, -1))}>‹</button>
        <h2>{dayLabel(date, today)}</h2>
        <button aria-label="Next day" disabled={date >= today} onClick={() => setDate(shiftDate(date, 1))}>›</button>
        <Bell count={date === today ? messages.length : 0} onOpen={() => setBellOpen(true)} />
      </nav>
      {bellOpen && (
        <MessagePanel onClose={() => setBellOpen(false)}>
          {date === today && messages.length ? (
            messages.map((m) => <div key={m.key}>{m.node}</div>)
          ) : (
            <p className="muted">No new messages. Wins and notes show here.</p>
          )}
        </MessagePanel>
      )}

      {goal && <GoalStrip goal={goal} onOpen={onGoal} />}

      {/* With targets, the ring card shows the day, so the totals are for screen readers only. */}
      <dl className="macros day-total" data-quiet={targets && target ? '' : undefined} aria-label="Day total">
        <div><dt>Calories</dt><dd><CountUp value={day.kcal} /></dd></div>
        <div><dt>Protein</dt><dd><CountUp value={day.proteinG} format={num} /> g</dd></div>
        <div><dt>Carbs</dt><dd><CountUp value={day.carbG} format={num} /> g</dd></div>
        <div><dt>Fat</dt><dd><CountUp value={day.fatG} format={num} /> g</dd></div>
      </dl>

      {targets && target && <LeftToday target={dayTarget ?? target} eaten={day} checks={checks} byCoach={byCoach} onEdit={() => setEditingTargets(true)} />}
      {split && split.kind !== 'same' && <p className="muted day-split">{split.reason}</p>}
      {isToday && target && !byCoach && (() => {
        const offer = balance?.from === today || balanceNo === today ? null : balanceOffer(yesterdayKcal, (splitTarget ?? target).kcal, diet?.sex === 'male' ? 1500 : 1200)
        return offer && (
          <BalanceCard
            offer={offer}
            onYes={() => setBalance(saveBalance(userId, { from: today, less: offer.less }))}
            onNo={() => setBalanceNo(saveBalanceNo(userId, today))}
          />
        )
      })()}
      {next && (
        <NextUpCard
          next={next}
          onUsual={next.meal && usuals[next.meal] ? () => logUsual(next.meal!) : undefined}
          onAdd={() => openAdd(next.meal ?? mealNow(new Date()))}
          onWorkout={onWorkout}
          onWeigh={onWeigh}
        />
      )}
      {checks && (
        <TodayList checks={checks} week={week?.days.some((d) => d.mark === 'done') ? week : null} weight={date === today ? weightTile(weights, today) : null} onWeigh={onWeigh} />
      )}
      {peek && <p className="peek muted">{peek}</p>}
      {date === today && missed.length > 0 && (
        <section className="info" role="status" aria-label="Days not logged">
          <p>{missedText(missed)}</p>
          {missed.map((d) => (
            <button key={d} className="link" onClick={() => setDate(d)}>
              Open {missedDayName(d)}
            </button>
          ))}{' '}
          <button className="link" onClick={hideMissed}>Not now</button>
        </section>
      )}
      {date === today && <InstallCard today={today} />}
      {date === today && <WeeklyTip monday={weekStart(today)} goal={diet?.goal ?? null} seed={userId} />}
      {!bellOpen && messages[0]?.node}
      {offer?.checks && (
        <section className="info stuck" role="status" aria-label="Weight not moving">
          <p>{offer.message}</p>
          <p>Try these first:</p>
          <ul>
            {offer.checks.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          {offer.stallChoices?.length ? (
            <>
              <p>Or pick another way:</p>
              <ul>
                {offer.stallChoices.map((c) => (
                  <li key={c.kind}>
                    {c.reason}{' '}
                    <button className="link" onClick={() => void takeChoice(c.values)}>{c.kind === 'ease' ? 'Eat a bit more' : 'Stop the diet'}</button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {offer.breakValues ? (
            <>
              <button className="link" onClick={() => void takeBreak()}>Take a 2-week break</button>{' '}
              <button className="link" onClick={holdOk}>Not now</button>
            </>
          ) : (
            <button className="link" onClick={holdOk}>OK</button>
          )}
        </section>
      )}
      {offer && !offer.checks && (
        <p className="info" role="status" aria-label="Next step">
          {offer.message}{' '}
          {offer.hold ? (
            <button className="link" onClick={holdOk}>OK</button>
          ) : (
            <>
              <button className="link" onClick={() => void takeStep()}>Use it</button>{' '}
              <button className="link" onClick={stepLater}>Not now</button>
            </>
          )}
        </p>
      )}
      {planOffer && (
        <section className="info" role="status" aria-label="Targets from your meal plan">
          <p>{planOffer.why}</p>
          <button className="link" onClick={() => void takePlanTargets()}>Use these targets</button>{' '}
          <button className="link" onClick={() => setPlanOffer(null)}>Keep my targets</button>
        </section>
      )}
      {targets && target === null && (
        <button className="set-targets" onClick={() => setEditingTargets(true)}>Set your daily targets</button>
      )}

      {eatsNonveg && (
        <p className="info" role="status" aria-label="Veg day">
          {vegWhy ? `${vegWhy}.` : weekday ? `${weekday} is usually a veg day, but you’re eating non-veg today.` : null}{' '}
          {vegWhy ? (
            weekday && choice !== 'veg' ? (
              <button className="link" onClick={() => choose('nonveg')}>I’m eating non-veg today</button>
            ) : (
              <button className="link" onClick={() => choose(null)}>Not a veg day</button>
            )
          ) : weekday ? (
            <button className="link" onClick={() => choose(null)}>Make it a veg day again</button>
          ) : (
            <button className="link" onClick={() => choose('veg')}>Make today a veg day</button>
          )}
        </p>
      )}
      {!saved && mealPlans && target && (
        <button className="set-targets" onClick={() => setPlanning(true)}>
          Make a meal plan
        </button>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {removed && (
        <div className="undo-bar" role="status">
          <span>Removed {removed.foodName}.</span>
          <button onClick={() => void undoRemove()}>Undo</button>
          <button aria-label="Close" onClick={() => setRemoved(null)}>×</button>
        </div>
      )}
      <SyncNote sync={sync} noun={['entry', 'entries']} />
      {entries === null && <Skeleton cards={1} lines={1} />}

      {entries &&
        (shownPlan ? (
          <Suspense fallback={plainMeals}>
            <TodayPlan
              saved={shownPlan}
              olderPlan={pastDay && shownPlan.id !== saved?.id}
              excluded={excluded}
              vegWhy={vegWhy}
              date={date}
              entries={entries}
              pending={pending}
              onTick={tick}
              onRemove={(id) => void remove(id)}
              actionsFor={actionsFor}
              onAdd={openAdd}
              onChangePlan={mealPlans && !(pastDay && shownPlan.id !== saved?.id) ? () => setPlanning(true) : undefined}
              byCoach={!!userId && !!shownPlan.createdBy && shownPlan.createdBy !== userId}
              owner={owner(name)}
              chips={diet ? mealChips({ goal: diet.goal ?? null, dietPref: diet.dietPref }) : []}
            />
          </Suspense>
        ) : (
          <div className="meals">
            <h2>Meals</h2>
            {plainMeals}
          </div>
        ))}
      {entries && date === today && (
        <button className="fab" onClick={() => openAdd(mealNow(new Date()))}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          Add food
        </button>
      )}
    </main>
  )
}

/** "Goal 70 kg. 2.4 kg to go." with a bar that fills (T-154). */
function GoalStrip({ goal, onOpen }: { goal: GoalWeight; onOpen?: () => void }) {
  const body = (
    <>
      <span>{goal.text}</span>
      <span className="bar" aria-hidden="true">
        <span style={{ width: `${goal.percent}%` }} />
      </span>
    </>
  )
  return onOpen ? (
    <button className="goal-strip" aria-label={`${goal.text} See your progress`} onClick={onOpen}>
      {body}
    </button>
  ) : (
    <p className="goal-strip">{body}</p>
  )
}

/** "Today: 2 of 4 done" with a tick for each (T-156). */
/** The newest weight and its change over the last week or so, for the Weight tile (T-275). */
function weightTile(weights: WeighIn[] | null, today: string): { kg: number; change: number | null } | null {
  if (!weights?.length) return null
  const sorted = [...weights].sort((x, y) => (x.date < y.date ? -1 : 1))
  const last = sorted[sorted.length - 1]
  const weekAgo = shiftDate(today, -7)
  const before = [...sorted].reverse().find((w) => w.date <= weekAgo)
  return { kg: last.kg, change: before ? Math.round((last.kg - before.kg) * 10) / 10 : null }
}

/** Today's small tiles (T-275): this week, weight, and the day's checklist.
 * Two tiles show; the checklist items stay for screen readers. */
function TodayList({
  checks,
  week,
  weight,
  onWeigh,
}: {
  checks: TodayChecks
  week: KindWeek | null
  weight: { kg: number; change: number | null } | null
  onWeigh?: () => void
}) {
  const done = checks.items.filter((i) => i.done).length
  const weekSplit = week?.line.match(/^(\d+ of \d+) (.*)$/)
  const tiles: ReactNode[] = []
  if (week)
    tiles.push(
      <div key="week" className="tile tile-cyan week">
        <span className="tile-k">This week</span>
        <p role="status" aria-label="This week">
          {weekSplit ? (
            <>
              <strong className="tile-big">{weekSplit[1]}</strong> <span className="tile-k">{weekSplit[2]}</span>
            </>
          ) : (
            week.line
          )}
        </p>
        <span className="week-dots" aria-hidden="true">
          {week.days.map((d) => (
            <span key={d.date} className={`dot ${d.mark}`} />
          ))}
        </span>
      </div>,
    )
  if (!week)
    tiles.push(
      <div key="today" className="tile tile-cyan" aria-hidden="true">
        <span className="tile-k">Today</span>
        <strong className="tile-big">{done} of {checks.items.length}</strong>
        <span className="tile-k">done</span>
      </div>,
    )
  tiles.push(
    <button
      key="weight"
      type="button"
      className="tile tile-sky weight-tile"
      onClick={onWeigh}
      aria-label={weight ? `Weight ${num(weight.kg)} kg. Open Progress` : 'Weight. Log your weight'}
    >
      <span className="tile-k">Weight</span>
      <strong className="tile-big">{weight ? num(weight.kg) : '—'}</strong>
      <span className="tile-k">
        {!weight ? 'Tap to log' : weight.change === null || weight.change === 0 ? 'kg' : `kg, ${weight.change < 0 ? 'down' : 'up'} ${num(Math.abs(weight.change))}`}
      </span>
    </button>,
  )
  return (
    <section className="today-list" aria-label="Today checklist">
      <h3 className="sr-only">{checks.text}</h3>
      <ul className="sr-only">
        {checks.items.map((i) => (
          <li key={i.key} data-done={i.done ? '' : undefined}>
            <span aria-hidden="true">{i.done ? '✓' : '○'}</span> {i.label}
            <span className="sr-only">{i.done ? ', done' : ', not yet'}</span>
          </li>
        ))}
      </ul>
      {tiles}
    </section>
  )
}

/** Messages in a panel that slides in from the side (T-164). A tap outside
 * or Escape closes it. */
function MessagePanel({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [onClose])
  return (
    <>
      {/* A tap outside closes the panel. Keyboard users press Escape (above). */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div className="panel-shade" data-testid="panel-shade" onClick={onClose} />
      <aside className="message-panel" role="dialog" aria-modal="true" aria-label="Messages">
        <header className="sheet-head">
          <h2>Messages</h2>
          <button className="link" onClick={onClose} autoFocus>Close</button>
        </header>
        {children}
      </aside>
    </>
  )
}

/** The bell at the top of Today, with how many messages wait (T-162). */
function Bell({ count, onOpen }: { count: number; onOpen: () => void }) {
  return (
    <button className="bell" aria-label={count ? `Messages, ${count} new` : 'Messages'} onClick={onOpen}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
        <path d="M10 20.5a2 2 0 0 0 4 0" />
      </svg>
      {count > 0 && <span className="badge" aria-hidden="true">{count}</span>}
    </button>
  )
}

function LeftToday({
  target,
  eaten,
  checks,
  byCoach,
  onEdit,
}: {
  target: DietTarget
  eaten: TargetValues
  /** Today's checklist; "Day done" shows on the ring (T-156). */
  checks: TodayChecks | null
  byCoach: boolean
  onEdit: () => void
}) {
  const left = remaining(target, eaten)
  // Calories left sit big in the ring; each part shows "eaten of target" (T-275).
  const over = left.kcal < 0
  const bars: [string, MacroKey][] = [
    ['Protein', 'proteinG'],
    ['Carbs', 'carbG'],
    ['Fat', 'fatG'],
  ]
  return (
    <section className="left" aria-label="Eaten today">
      <div className="calories" aria-label="Calories">
        <div className="ring">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle className="ring-track" cx="60" cy="60" r="52" />
            <circle className="ring-fill" cx="60" cy="60" r="52" pathLength="100" strokeDasharray={`${share(eaten.kcal, target.kcal)} 100`} />
          </svg>
          <span className="ring-text">
            <strong><CountUp value={Math.abs(left.kcal)} format={(n) => num(Math.round(n))} /></strong>
            <span>{over ? 'calories over' : 'calories left'}</span>
          </span>
        </div>
        {checks?.dayDone && <strong className="day-done">Day done ✓</strong>}
        <small className="gap" data-over={over ? '' : undefined}>{num(eaten.kcal)} of {num(target.kcal)} eaten</small>
        {checks?.overNote && <small className="kind">{checks.overNote}</small>}
      </div>
      <div className="bars">
        {bars.map(([name, key]) => (
          <div key={key} aria-label={name}>
            <span className="bar-name">{name}</span>
            <strong>{num(eaten[key])} of {num(target[key])} g</strong>
            <span className="bar" aria-hidden="true">
              <span style={{ width: `${share(eaten[key], target[key])}%` }} />
            </span>
            {left[key] < 0 && <small className="gap" data-over="">{num(-left[key])} g over</small>}
          </div>
        ))}
      </div>
      <footer>
        <span className="muted">{byCoach ? 'Targets set by your coach' : ''}</span>
        <button className="link" onClick={onEdit}>Edit targets</button>
      </footer>
    </section>
  )
}

const round1 = (n: number) => Math.round(n * 10) / 10

/** A number as people write it: 2,015 or 141.4. */
const num = (n: number) => (Math.round(n * 10) / 10).toLocaleString('en-IN')

/** How much of a target is eaten, as 0 to 100. */
const share = (eaten: number, target: number) => (target > 0 ? Math.min(100, Math.max(0, (eaten / target) * 100)) : 0)
