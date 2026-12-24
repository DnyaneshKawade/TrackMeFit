// Changing the meal plan from the Food tab (spec T-061): amounts, swaps,
// removing and adding foods, with a check against the targets; or a new plan
// made the same way as at signup. Nothing is kept until the person saves.
// Loaded only when opened.

import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import type { Macros } from '../engine/diet'
import { moveMealItem } from '../engine/mealPlanMove'
import { MEALS, addFoundItem, copyItem, emptyPlan, planCheck, removeItem, setItemGrams, swapItem, swapOptions, tidyPlan, type MealName, type MealPlan } from '../engine/mealPlan'
import type { DietTag } from '../food/types'
import type { CustomFood, NewCustomFood } from '../food/custom'
import type { FoodFinder } from '../food/finder'
import type { Food } from '../food/types'
import type { AcceptedMealPlan } from '../profile/MealPlanStep'
import { savedOn, type SavedMealPlan } from '../profile/mealPlanStore'
import { PLAN_FOODS_BY_ID, planFoodsFor } from '../profile/planFoods'
import { ConfirmDelete } from '../ui/ConfirmDelete'
import { DragHandle } from '../ui/DragHandle'
import { AddFood } from './AddFood'
import { PLAN_MEAL } from './planTicks'
import type { LogEntry, NewLogEntry } from './types'

/** The Food tab's food search, to add any food to the plan (T-061b). */
export interface PlanSearch {
  index: FoodFinder | null
  recent: LogEntry[] | null
  myFoods: CustomFood[]
  /** Starts loading the above. */
  prepare: () => void
  onCreate: (food: NewCustomFood) => Promise<Food>
  onRemoveFood: (id: string) => Promise<void>
}
import '../training/training.css'
import '../profile/profile.css'
import './log.css'
import { Skeleton } from '../ui/Skeleton'

const MealPlanStep = lazy(() => import('../profile/MealPlanStep'))

const fmt = (n: number) => Math.round(n).toLocaleString('en-IN')

export default function PlanEditor({
  saved,
  name,
  targets,
  excluded,
  blocked,
  counts,
  loadWeight,
  search,
  onSave,
  onDelete,
  history,
  onClose,
}: {
  saved: SavedMealPlan | null
  /** The client's first name when their coach edits the plan (T-078). */
  name?: string
  /** Today's calorie and macro targets; null when none are set. */
  targets: Macros | null
  /** Foods the person's diet leaves out (not the day's veg rule). */
  excluded: Set<DietTag>
  /** The health check said a doctor or coach should plan meals. */
  blocked: boolean
  /** The usual day from signup, for a new plan. */
  counts: Record<string, number>
  /** The latest weight, for a new plan; null when none is logged. */
  loadWeight: () => Promise<number | null>
  search: PlanSearch
  onSave: (plan: MealPlan, picks: string[]) => Promise<void>
  /** Deletes the saved plan; only the person can, not their coach (T-129). */
  onDelete?: () => Promise<void>
  /** Plans saved before, newest first (T-202). */
  history?: () => Promise<SavedMealPlan[]>
  onClose: () => void
}) {
  // A new plan first asks how to make it (T-131): build it or have one suggested.
  const [mode, setMode] = useState<'edit' | 'choose' | 'suggest'>(saved ? 'edit' : 'choose')
  const [plan, setPlan] = useState<MealPlan | null>(saved?.plan ?? null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState<MealName | null>(null)
  const foods = useMemo(() => planFoodsFor(excluded), [excluded])

  const save = async (p: MealPlan, picks: string[]) => {
    setBusy(true)
    setError(null)
    try {
      await onSave(tidyPlan(p), picks)
    } catch {
      setError('Couldn’t save the plan. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const whose = name ? `${name}’s` : 'your'
  const own = mode === 'edit' && !saved
  const title = mode === 'edit' ? (own ? `Build ${whose} own meal plan` : `Change ${whose} meal plan`) : name ? `New meal plan for ${name}` : 'New meal plan'
  const empty = !plan || plan.meals.every((m) => m.items.length === 0)
  const buildOwn = () => {
    if (!targets) return
    setPlan(emptyPlan(targets))
    setMode('edit')
  }

  if (adding && plan) {
    const meal = adding
    const addFound = async (e: NewLogEntry) => {
      const food = (await search.index?.byIds([e.foodId]).catch(() => null))?.get(e.foodId)
      const macros = { kcal: e.kcal, proteinG: e.proteinG, carbG: e.carbG, fatG: e.fatG }
      setPlan(addFoundItem(plan, meal, { foodId: e.foodId, name: e.foodName, grams: e.grams ?? 0, macros, tags: food?.tags }))
      setAdding(null)
    }
    return (
      <AddFood
        meal={PLAN_MEAL[meal]}
        target={`${meal} in ${whose} plan`}
        quickAdd={false}
        date=""
        index={search.index}
        recent={search.recent}
        myFoods={search.myFoods}
        onAdd={addFound}
        onCreate={search.onCreate}
        onRemoveFood={search.onRemoveFood}
        onClose={() => setAdding(null)}
      />
    )
  }

  return (
    <section className="plan-editor meal-plan" aria-label={title}>
      <header className="sheet-head">
        <h2>{title}</h2>
        <button className="link" onClick={onClose}>Cancel</button>
      </header>
      {(targets ?? plan?.targets) && <PlanMacros goal={(targets ?? plan?.targets)!} totals={mode === 'edit' ? plan?.totals : undefined} />}
      {error && <p className="error" role="alert">{error}</p>}
      {mode === 'edit' && plan ? (
        <EditPlan
          name={name}
          plan={plan}
          foods={foods}
          goal={targets ?? plan.targets}
          onChange={setPlan}
          onMove={(meal, from, to) => setPlan((p) => p && moveMealItem(p, meal, from, to))}
          onAdd={(meal) => {
            search.prepare()
            setAdding(meal)
          }}
        />
      ) : mode === 'suggest' ? (
        <>
          <NewPlan name={name} targets={targets} excluded={excluded} blocked={blocked} counts={counts} loadWeight={loadWeight} onAccept={(a) => void save(a.plan, a.picks)} />
          <button className="link" onClick={() => setMode('choose')}>
            Back
          </button>
        </>
      ) : !targets ? (
        <p className="info">{noTargets(name)}</p>
      ) : (
        <div className="plan-choice" role="group" aria-label="How to make the plan">
          <div className="own-plan">
            <button className="primary" onClick={buildOwn}>{name ? `Build ${name}’s plan` : 'Build my own plan'}</button>
            <p className="muted">Start with empty meals and add each food yourself.</p>
          </div>
          <div className="own-plan">
            <button className="secondary" onClick={() => setMode('suggest')}>Suggest a plan</button>
            <p className="muted">{name ? `Pick protein foods ${name} likes. We make a plan to fit ${name}’s targets.` : 'Pick protein foods you like. We make a plan to fit your targets.'}</p>
          </div>
        </div>
      )}
      {mode === 'edit' && plan && (
        <div className="editor-actions">
          <button className="primary" disabled={busy || empty} onClick={() => void save(plan, saved?.picks ?? [])}>
            Save plan
          </button>
          {empty && <p className="muted">Add at least one food to save the plan.</p>}
          <button className="link" onClick={() => setMode('choose')}>
            Make a new plan
          </button>
          {saved && history && <PastPlans load={history} currentId={saved.id} onUse={(p) => setPlan(p.plan)} />}
          {saved && onDelete && (
            <ConfirmDelete label="Delete meal plan" danger question="Delete your meal plan? Foods you already logged stay. You can’t undo this." onConfirm={onDelete} />
          )}
        </div>
      )}
    </section>
  )
}

/** Plans saved before (T-202): each with its dates, and "Use this plan again"
 * to load it into the editor. Read only when opened. */
function PastPlans({ load, currentId, onUse }: { load: () => Promise<SavedMealPlan[]>; currentId: string; onUse: (p: SavedMealPlan) => void }) {
  const [list, setList] = useState<SavedMealPlan[] | null>(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)
  const show = () => {
    setOpen(true)
    setError(false)
    load().then(setList, () => setError(true))
  }
  if (!open) return <button className="link" onClick={show}>See past plans</button>
  // Newest first: each plan was in use until the next one was saved.
  const rows = (list ?? []).map((p, i, all) => ({ p, until: i > 0 ? savedOn(all[i - 1].createdAt) : null })).filter((r) => r.p.id !== currentId)
  return (
    <section aria-label="Past meal plans">
      <h3>Past meal plans</h3>
      {error && <p className="error">Couldn’t load your past plans. Check your connection.</p>}
      {!list && !error && <Skeleton cards={1} lines={1} />}
      {list && rows.length === 0 && <p className="muted">No past plans yet.</p>}
      <ul className="session-list">
        {rows.map(({ p, until }) => (
          <li key={p.id}>
            <strong>
              {shortDay(savedOn(p.createdAt))}
              {until ? ` to ${shortDay(until)}` : ''}
            </strong>{' '}
            <span className="muted">
              {fmt(p.plan.totals.kcal)} calories, {Math.round(p.plan.totals.proteinG)} g protein
            </span>{' '}
            <button className="link" aria-label={`Use the plan from ${shortDay(savedOn(p.createdAt))} again`} onClick={() => onUse(p)}>
              Use this plan again
            </button>
          </li>
        ))}
      </ul>
      {rows.length > 0 && <p className="muted">Using an old plan loads it here. Save to keep it.</p>}
    </section>
  )
}

const shortDay = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

/** Calories, protein, carbs and fat at the top while making a plan (T-131). */
function PlanMacros({ goal, totals }: { goal: Macros; totals?: Macros }) {
  const rows: [string, keyof Macros, string][] = [
    ['Calories', 'kcal', ''],
    ['Protein', 'proteinG', ' g'],
    ['Carbs', 'carbG', ' g'],
    ['Fat', 'fatG', ' g'],
  ]
  return (
    <dl className="macros plan-macros" aria-label={totals ? 'This plan and your targets' : 'Your targets'}>
      {rows.map(([label, key, unit]) => (
        <div key={key}>
          <dt>{label}</dt>
          {totals ? (
            <dd>
              {fmt(totals[key])}
              {unit}
              <small className="muted">target {fmt(goal[key])}</small>
            </dd>
          ) : (
            <dd>
              {fmt(goal[key])}
              {unit}
            </dd>
          )}
        </div>
      ))}
    </dl>
  )
}

function EditPlan({
  plan,
  foods,
  goal,
  onChange,
  onMove,
  onAdd,
  name,
}: {
  /** The client's first name when their coach edits the plan (T-185). */
  name?: string
  plan: MealPlan
  foods: ReturnType<typeof planFoodsFor>
  goal: Macros
  onChange: (p: MealPlan) => void
  /** Moves a food up or down its meal; works from the newest plan while dragging. */
  onMove: (meal: MealName, from: number, to: number) => void
  onAdd: (meal: MealName) => void
}) {
  const [amounts, setAmounts] = useState<Record<string, string>>({})
  const byMeal = new Map(plan.meals.map((m) => [m.name, m]))
  return (
    <>
      <p className="info" role="status" aria-label="Plan check">
        The day comes to about {fmt(plan.totals.kcal)} calories and {Math.round(plan.totals.proteinG)} g protein. {planCheck(plan.totals, goal, name)}
      </p>
      {MEALS.map((name: MealName) => {
        const items = byMeal.get(name)?.items ?? []
        return (
          <section key={name} className="plan-meal" aria-label={name}>
            <h3>{name}</h3>
            <ul className="plan-items" data-reorder>
              {items.map((i, index) => {
                const f = PLAN_FOODS_BY_ID.get(i.foodId)
                const key = `${name}:${index}:${i.foodId}`
                const text = amounts[key] ?? String(i.grams)
                const commit = () => {
                  const g = Number(text.replace(',', '.'))
                  setAmounts((a) => {
                    const next = { ...a }
                    delete next[key]
                    return next
                  })
                  if (g > 0 && g !== i.grams) onChange(setItemGrams(plan, name, index, g, foods))
                }
                const options = f ? swapOptions(f, foods) : []
                return (
                  <li key={key} data-reorder-row>
                    <DragHandle label={`${i.name} in ${name}`} index={index} count={items.length} onMove={(from, to) => onMove(name, from, to)} />
                    <span className="item-main">
                      <strong>{i.name}</strong>{' '}
                      <input
                        className="grams"
                        aria-label={`${i.name} grams at ${name}`}
                        inputMode="decimal"
                        value={text}
                        onChange={(e) => setAmounts({ ...amounts, [key]: e.target.value })}
                        onBlur={commit}
                        onKeyDown={(e) => e.key === 'Enter' && commit()}
                      />{' '}
                      g {i.weighed}
                      {i.hint && <span className="muted">, {i.hint}</span>}
                      <small className="muted reason">
                        {fmt(i.macros.kcal)} calories, {Math.round(i.macros.proteinG)} g protein. {i.reason}
                      </small>
                    </span>
                    <span className="item-actions">
                      {options.length > 0 && (
                        <select aria-label={`Swap ${i.name} at ${name}`} value="" onChange={(e) => e.target.value && onChange(swapItem(plan, name, i.foodId, PLAN_FOODS_BY_ID.get(e.target.value)!, foods))}>
                          <option value="">Swap</option>
                          {options.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                        </select>
                      )}
                      <select aria-label={`Copy ${i.name} to another meal`} value="" onChange={(e) => e.target.value && onChange(copyItem(plan, name, index, e.target.value as MealName))}>
                        <option value="">Copy to</option>
                        {MEALS.filter((m) => m !== name).map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <button className="link" aria-label={`Remove ${i.name} from ${name}`} onClick={() => onChange(removeItem(plan, name, index))}>
                        Remove
                      </button>
                    </span>
                  </li>
                )
              })}
            </ul>
            <button className="add" onClick={() => onAdd(name)}>
              + Add a food
            </button>
          </section>
        )
      })}
    </>
  )
}

/** Asks for targets first: the client's when a coach makes the plan (T-184). */
const noTargets = (name?: string) => (name ? `Set ${name}’s daily targets first. The plan is made to fit them.` : 'Set your daily targets first. The plan is made to fit them.')

function NewPlan({
  targets,
  excluded,
  blocked,
  counts,
  loadWeight,
  onAccept,
  name,
}: {
  /** The client's first name when their coach makes the plan (T-184). */
  name?: string
  targets: Macros | null
  excluded: Set<DietTag>
  blocked: boolean
  counts: Record<string, number>
  loadWeight: () => Promise<number | null>
  onAccept: (a: AcceptedMealPlan) => void
}) {
  const [weight, setWeight] = useState<number | null | undefined>(undefined)
  const [typed, setTyped] = useState('')
  useEffect(() => {
    let live = true
    loadWeight().then(
      (w) => live && setWeight(w),
      () => live && setWeight(null),
    )
    return () => {
      live = false
    }
  }, [loadWeight])

  if (!targets) return <p className="info">{noTargets(name)}</p>
  if (weight === undefined) return <Skeleton cards={1} lines={1} />
  if (weight === null && !blocked) {
    const kg = Number(typed.replace(',', '.'))
    return (
      <form
        className="set-row"
        onSubmit={(e) => {
          e.preventDefault()
          if (kg >= 25 && kg <= 300) setWeight(kg)
        }}
      >
        <label>
          {name ? `${name}’s weight today (kg)` : 'Your weight today (kg)'}{' '}
          <input inputMode="decimal" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </label>
        <button className="primary" disabled={!(kg >= 25 && kg <= 300)}>
          Next
        </button>
      </form>
    )
  }
  return (
    <Suspense fallback={<Skeleton cards={1} lines={1} />}>
      <MealPlanStep
        targets={targets}
        weightKg={weight ?? 0}
        counts={counts}
        excluded={excluded}
        blocked={blocked}
        accepted={null}
        start="pick"
        name={name}
        onAccept={(a) => a && onAccept(a)}
      />
    </Suspense>
  )
}
