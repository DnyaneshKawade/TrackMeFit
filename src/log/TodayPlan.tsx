// The day on the Food tab with the saved meal plan (T-058c) inside each meal
// (T-063): planned items show faded under their meal with a tick box, and a
// tick logs them as normal entries (T-060). On a veg day the meat, fish and
// egg items are swapped for veg protein foods, with the reason.
// Loaded only when the person has a saved plan.

import { useEffect, useMemo, useRef, useState } from 'react'
import { vegDayPlan } from '../engine/mealPlan'
import type { DietTag } from '../food/types'
import type { SavedMealPlan } from '../profile/mealPlanStore'
import { PLAN_FOODS, planFoodsFor } from '../profile/planFoods'
import { EntryInfo, EntryRow, FoodRow, MealSection, type EntryActions } from './MealSection'
import { PLAN_MEAL, planEntry, planRows, resized, tickedEntries, tickState, type PlanRow, type TickState } from './planTicks'
import { MEAL_NAMES, MEALS, type LogEntry, type Meal, type NewLogEntry } from './types'

const SKIP_KEY = 'tmf.planSkip.'

function readSkipped(date: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(SKIP_KEY + date) ?? '[]') as string[])
  } catch {
    return new Set()
  }
}

function TickBox({ label, state, disabled, onChange }: { label: string; state: TickState; disabled: boolean; onChange: (on: boolean) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = state === 'some'
  }, [state])
  return <input ref={ref} type="checkbox" aria-label={label} checked={state === 'all'} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
}

export default function TodayPlan({
  saved,
  excluded,
  vegWhy,
  date,
  entries,
  pending,
  onTick,
  onRemove,
  actionsFor,
  onAdd,
  onChangePlan,
  olderPlan,
  byCoach = false,
  owner = 'Your',
  chips = [],
}: {
  saved: SavedMealPlan
  excluded: Set<DietTag>
  vegWhy: string | null
  date: string
  /** The day's log, loaded. */
  entries: LogEntry[]
  /** Entries still waiting for internet. */
  pending: Set<string>
  /** Logs the added entries and removes the entries with these ids. */
  onTick: (add: NewLogEntry[], remove: string[]) => Promise<void>
  onRemove: (id: string) => void
  /** Change the amount or copy a food added by hand (T-134). */
  actionsFor?: (e: LogEntry) => EntryActions
  onAdd: (meal: Meal) => void
  /** Opens the plan editor (T-061). */
  onChangePlan?: () => void
  /** On a past day with an older plan: says so (T-202). */
  olderPlan?: boolean
  /** The person's coach saved this plan (T-078). */
  byCoach?: boolean
  /** "Riya’s", for "Riya’s meal plan" (T-159). */
  owner?: string
  /** Small chips from the person's answers, such as "Lose fat" and "Veg". */
  chips?: string[]
}) {
  const plan = useMemo(() => {
    if (!vegWhy) return saved.plan
    const allowed = new Set(planFoodsFor(excluded).map((f) => f.id))
    // Foods added from search stay unless their tags are left out today.
    for (const m of saved.plan.meals) for (const i of m.items) if (i.weighed === 'as eaten' && !i.tags?.some((t) => excluded.has(t))) allowed.add(i.foodId)
    return vegDayPlan(saved.plan, PLAN_FOODS, allowed, saved.picks, vegWhy)
  }, [saved, excluded, vegWhy])
  // Planned foods removed for today with the bin. Kept on this phone only;
  // "Change plan" removes a food for every day.
  const [skipped, setSkipped] = useState<Set<string>>(() => readSkipped(date))
  useEffect(() => setSkipped(readSkipped(date)), [date])
  const skip = (key: string) => {
    const next = new Set(skipped).add(key)
    setSkipped(next)
    try {
      localStorage.setItem(SKIP_KEY + date, JSON.stringify([...next]))
    } catch {
      // Without storage the food is hidden until the page reloads.
    }
  }
  const rows = useMemo(() => planRows(saved.id, plan.meals).filter((r) => !skipped.has(r.key)), [saved.id, plan, skipped])
  const ticked = useMemo(() => tickedEntries(entries), [entries])
  const [busy, setBusy] = useState(false)

  const run = async (add: NewLogEntry[], remove: string[]) => {
    if (!add.length && !remove.length) return
    setBusy(true)
    try {
      await onTick(add, remove)
    } finally {
      setBusy(false)
    }
  }
  /** Ticks or unticks a set of rows, touching only the ones that change. */
  const set = (list: PlanRow[], on: boolean) =>
    run(
      on ? list.filter((r) => !ticked.has(r.key)).map((r) => planEntry(r.item, r.key, r.meal, date)) : [],
      on ? [] : list.flatMap((r) => (ticked.has(r.key) ? [ticked.get(r.key)!.id] : [])),
    )
  const state = (list: PlanRow[]) => tickState(list.map((r) => r.key), ticked)
  const planKeys = new Set(rows.map((r) => r.key))
  const done = rows.filter((r) => ticked.has(r.key)).length

  const plannedRow = (r: PlanRow) => {
    const i = r.item
    const logged = ticked.get(r.key)
    const planned = planEntry(i, r.key, r.meal, date)
    const box = <TickBox label={`Ate ${i.name}`} state={logged ? 'all' : 'none'} disabled={busy} onChange={(on) => void set([r], on)} />
    const info = logged ? (
      <EntryInfo entry={logged} pending={pending.has(logged.id)} />
    ) : (
      <div>
        <span>{i.name}</span>
        <span className="muted">
          {i.grams} g {i.weighed}
          {i.hint && `, ${i.hint}`} · {Math.round(i.macros.kcal)} calories
        </span>
      </div>
    )
    // The pen logs a new amount; the copy is a food added by hand, not a tick.
    return (
      <FoodRow
        key={r.key}
        className={logged ? 'planned ticked' : 'planned'}
        tick={box}
        info={info}
        tools={{
          name: i.name,
          meal: PLAN_MEAL[r.meal],
          grams: logged ? logged.grams : planned.grams,
          onAmount: (g) => (logged ? run([resized(logged, g)], [logged.id]) : run([resized(planned, g)], [])),
          onCopy: (m) => run([{ ...(logged ?? planned), meal: m, planItem: undefined }], []),
          onRemove: () => (logged ? void set([r], false) : skip(r.key)),
        }}
      >
        {vegWhy && i.reason.startsWith(vegWhy) && <small className="muted reason">{i.reason}</small>}
      </FoodRow>
    )
  }

  return (
    <>
      <section className="today-plan" aria-label="Your meal plan">
        <label className="tick">
          <TickBox label="Ate the whole plan" state={state(rows)} disabled={busy} onChange={(on) => void set(rows, on)} />
          <span>
            <strong>{owner} meal plan{vegWhy ? ', veg today' : ''}</strong>{' '}
            <span className="muted">
              about {plan.totals.kcal.toLocaleString('en-IN')} calories, {Math.round(plan.totals.proteinG)} g protein, {done} of {rows.length} eaten
              {byCoach && '. Changed by your coach'}
            </span>
          </span>
        </label>
        {olderPlan && <p className="muted">This was your plan on this day. You changed it later.</p>}
        {chips.length > 0 && (
          <ul className="plan-chips" aria-label="Made for you">
            {chips.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
        {onChangePlan && (
          <button className="link change-plan" onClick={onChangePlan}>
            Change plan
          </button>
        )}
        {plan.notes
          .filter((n) => (vegWhy && n.startsWith(vegWhy)) || n.startsWith('Cereals are'))
          .map((n) => (
            <p key={n} className="muted">
              {n}
            </p>
          ))}
      </section>
      {MEALS.map((meal) => {
        const mealRows = rows.filter((r) => PLAN_MEAL[r.meal] === meal)
        const byHand = entries.filter((e) => e.meal === meal && !(e.planItem && planKeys.has(e.planItem)))
        return (
          <MealSection
            key={meal}
            meal={meal}
            entries={entries.filter((e) => e.meal === meal)}
            tick={mealRows.length > 0 && <TickBox label={`Ate all of ${MEAL_NAMES[meal]}`} state={state(mealRows)} disabled={busy} onChange={(on) => void set(mealRows, on)} />}
            onAdd={() => onAdd(meal)}
          >
            {mealRows.map(plannedRow)}
            {byHand.map((e) => (
              <EntryRow
                key={e.id}
                entry={e}
                pending={pending.has(e.id)}
                onRemove={() => onRemove(e.id)}
                actions={actionsFor?.(e)}
                extra
                tick={<TickBox label={`Ate ${e.foodName}`} state="all" disabled={busy} onChange={(on) => !on && onRemove(e.id)} />}
              />
            ))}
          </MealSection>
        )
      })}
    </>
  )
}
