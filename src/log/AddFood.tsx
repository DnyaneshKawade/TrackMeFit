import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { EmptyArt } from '../ui/EmptyArt'
import { amountFor, type Food } from '../food/types'
import { smartFinder, type FoodFinder, type FoodReportInput } from '../food/finder'
import { isSmart, parseSmartQuery, serving, smartSummary } from '../food/smart'
import { looksLikeMeal, parseMealLine } from '../food/mealLine'
import { MIN_KCAL_LEFT, whatFits, type FitPick } from '../engine/whatFits'
import { usualMeal } from '../engine/usualMeal'
import { markVoiceNoteSeen, phoneListen, voiceNoteSeen, type Listen } from './voice'
import type { DietTag } from '../food/types'
import { useFoodSearch } from '../food/useFoodSearch'
import { foodCheck, mergeDuplicates, SOURCE_NAME } from '../food/trust'
import { OFF_ATTRIBUTION } from '../food/off'
import type { CustomFood, NewCustomFood, ShareStatus } from '../food/custom'
import {
  amountLabel,
  EMPTY_QUICK_FORM,
  entryFor,
  MAX_GRAMS,
  MEAL_NAMES,
  quickEntry,
  recentFoods,
  repeatEntry,
  type LogEntry,
  type Meal,
  type NewLogEntry,
  type QuickForm,
  type RecentFood,
} from './types'
import { useFeature } from '../features'

// The food and recipe forms load when first opened, to keep the first download small.
/** How long a search must find nothing before it counts as a miss. */
const MISS_WAIT_MS = 2000
const CreateFood = lazy(() => import('./CreateFood').then((m) => ({ default: m.CreateFood })))
const CreateRecipe = lazy(() => import('./CreateFood').then((m) => ({ default: m.CreateRecipe })))
const ScanFood = lazy(() => import('./ScanFood').then((m) => ({ default: m.ScanFood })))
const MealLine = lazy(() => import('./MealLine').then((m) => ({ default: m.MealLine })))

const STATE_HINT = { raw: 'Weigh it raw', cooked: 'Cooked weight', asSold: 'As sold' } as const

type View = 'search' | 'quick' | 'create' | 'recipe' | 'mine' | 'scan' | 'meal'

export function AddFood({
  meal,
  date,
  index,
  recent,
  myFoods,
  onAdd,
  onCreate,
  onRemoveFood,
  onShareFood,
  onClose,
  nonvegOff = null,
  target,
  quickAdd = true,
  onAddMany,
  left = null,
  excluded,
  dayEntries,
  listen,
}: {
  meal: Meal
  date: string
  /** Every food, the person's own first; null while loading. */
  index: FoodFinder | null
  /** Recent log entries, newest first; null while loading. */
  recent: LogEntry[] | null
  myFoods: CustomFood[]
  onAdd: (entry: NewLogEntry) => Promise<void>
  onCreate: (food: NewCustomFood) => Promise<Food>
  onRemoveFood: (id: string) => Promise<void>
  /** Ask to share an own food with everyone (T-042b). */
  onShareFood?: (id: string, on: boolean) => Promise<void>
  onClose: () => void
  /** On a non-veg-free day: a gentle note for meat, fish and egg foods. */
  nonvegOff?: string | null
  /** Where the food goes, for the heading and buttons; the meal by default. */
  target?: string
  /** Offer "Quick add" (calories only, no weight). */
  quickAdd?: boolean
  /** Logs several foods at once, for a meal typed in one line (T-190). */
  onAddMany?: (entries: NewLogEntry[]) => Promise<void>
  /** Calories and protein left today, for "What fits now" (T-190). */
  left?: { kcal: number; proteinG: number } | null
  /** Foods the person's diet leaves out today. */
  excluded?: Set<DietTag>
  /** The day's entries so far; the usual meal hides once the meal has food. */
  dayEntries?: LogEntry[] | null
  /** Voice typing (T-194); the phone's own when left out, null for none. */
  listen?: Listen | null
}) {
  const scanOn = useFeature('barcode scan')
  const to = target ?? MEAL_NAMES[meal]
  const [view, setView] = useState<View>('search')
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<Food | null>(null)
  // A scanned pack nobody added yet, kept with the new food (T-018c).
  const [newBarcode, setNewBarcode] = useState<string | undefined>()
  const [repeatError, setRepeatError] = useState<string | null>(null)
  // Every food shows, whatever the diet: people sometimes eat outside it.
  // Wishes like "veg under 200 calories" are read on the phone (T-190).
  const finder = useMemo(() => (index ? smartFinder(index) : null), [index])
  const found = useFoodSearch(finder, query, 30)
  const smart = useMemo(() => parseSmartQuery(query), [query])
  const asMeal = useMemo(() => (looksLikeMeal(query) ? parseMealLine(query) : null), [query])
  const pending = found.pending
  // The same food from two places shows once (T-049).
  const results = useMemo(() => mergeDuplicates(found.results), [found.results])
  // A search that still finds nothing after a short pause is counted, by its
  // words only, so we know which foods to add (T-042b).
  const missed = useRef(new Set<string>())
  const miss = !pending && results.length === 0 && query.trim().length >= 3 ? query.trim().toLowerCase() : null
  useEffect(() => {
    if (!miss || !index?.noteMiss || missed.current.has(miss)) return
    const timer = setTimeout(() => {
      missed.current.add(miss)
      index.noteMiss!(miss).catch(() => undefined)
    }, MISS_WAIT_MS)
    return () => clearTimeout(timer)
  }, [miss, index])
  const offered = useMemo(() => recentFoods(recent ?? []), [recent])
  // Recent foods open with their portions, looked up by id once.
  const [recentFoodsById, setRecentFoodsById] = useState<Map<string, Food>>(new Map())
  useEffect(() => {
    const ids = [...new Set([...offered.often, ...offered.recent].map((r) => r.entry.foodId))]
    if (!index || !ids.length) return
    let live = true
    index.byIds(ids).then(
      (m) => live && setRecentFoodsById(m),
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [index, offered])

  const fitsNow = useFitsNow(index, recent, left, excluded)
  const voice = useMemo(() => (listen === undefined ? phoneListen() : listen), [listen])
  // The person's usual foods for this meal (T-191), until the meal has food.
  const usual = useMemo(
    () => (recent && !dayEntries?.some((e) => e.meal === meal) ? usualMeal(recent, meal, date, MEAL_NAMES[meal]) : null),
    [recent, dayEntries, meal, date],
  )
  const addUsual = async () => {
    if (!usual) return
    setRepeatError(null)
    const list = usual.entries.map((e) => repeatEntry(e, meal, date))
    try {
      if (onAddMany) await onAddMany(list)
      else for (const e of list) await onAdd(e)
    } catch {
      setRepeatError('Couldn’t save. Check your connection and try again.')
    }
  }

  const repeat = async (e: LogEntry) => {
    setRepeatError(null)
    try {
      await onAdd(repeatEntry(e, meal, date))
    } catch {
      setRepeatError('Couldn’t save. Check your connection and try again.')
    }
  }

  const addPick = async (p: FitPick) => {
    setRepeatError(null)
    try {
      await onAdd(entryFor(p.food, p.grams, meal, date))
    } catch {
      setRepeatError('Couldn’t save. Check your connection and try again.')
    }
  }

  const created = (food: Food) => {
    setPicked(food)
    setNewBarcode(undefined)
    setView('search')
  }

  let body
  if (picked) {
    body = (
      <Amount
        food={picked}
        meal={meal}
        target={to}
        date={date}
        onAdd={onAdd}
        onBack={() => setPicked(null)}
        onReport={index?.report}
        note={nonvegOff && picked.tags?.some((t) => t === 'meat' || t === 'fish' || t === 'egg') ? nonvegOff : null}
      />
    )
  } else if (view === 'quick') {
    body = <QuickAdd meal={meal} target={to} date={date} onAdd={onAdd} onBack={() => setView('search')} />
  } else if (view === 'create') {
    body = <CreateFood initialName={query} barcode={newBarcode} onCreate={onCreate} onCreated={created} onBack={() => { setNewBarcode(undefined); setView('search') }} />
  } else if (view === 'scan') {
    body = (
      <ScanFood
        finder={index}
        onFound={(f) => { setPicked(f); setView('search') }}
        onAddNew={(code) => { setNewBarcode(code); setQuery(''); setView('create') }}
        onBack={() => setView('search')}
      />
    )
  } else if (view === 'recipe') {
    body = <CreateRecipe index={index} onCreate={onCreate} onCreated={created} onBack={() => setView('search')} />
  } else if (view === 'meal' && asMeal) {
    body = (
      <MealLine
        items={asMeal}
        finder={index}
        target={to}
        onLog={async (entries) => {
          if (onAddMany) return onAddMany(entries.map((e) => entryFor(e.food, e.grams, meal, date)))
          for (const e of entries) await onAdd(entryFor(e.food, e.grams, meal, date))
        }}
        onBack={() => setView('search')}
      />
    )
  } else if (view === 'mine') {
    body = <MyFoods foods={myFoods} onPick={setPicked} onRemove={onRemoveFood} onShare={onShareFood} onBack={() => setView('search')} />
  } else {
    const searching = query.trim() !== ''
    body = (
      <>
        <div className="search-row">
          <input
            className="search"
            aria-label="Search foods"
            placeholder="Search: dal, roti, paneer, Amul…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <Speak listen={voice} onText={setQuery} />
        </div>
        <div className="shortcuts">
          {scanOn && <button className="chip" onClick={() => setView('scan')}>Scan</button>}
          {quickAdd && <button className="chip" onClick={() => setView('quick')}>Quick add</button>}
          <button className="chip" onClick={() => setView('create')}>New food</button>
          <button className="chip" onClick={() => setView('recipe')}>New recipe</button>
          {myFoods.length > 0 && <button className="chip" onClick={() => setView('mine')}>My foods</button>}
        </div>
        {searching ? (
          <>
            {!index && <p className="muted">Loading foods…</p>}
            {asMeal && asMeal.length > 0 && (
              <button className="secondary meal-line" onClick={() => setView('meal')}>
                Add as one meal: {asMeal.length} {asMeal.length === 1 ? 'food' : 'foods'}
              </button>
            )}
            {isSmart(smart) && <p className="muted" role="note">{smartSummary(smart)}</p>}
            {index && !pending && results.length === 0 && (
              <div className="not-found empty">
                <EmptyArt kind="search" />
                <p className="muted">No match for “{query}”.</p>
                <button className="link" onClick={() => setView('create')}>Add “{query.trim()}” as a new food</button>
              </div>
            )}
            <ul className="results">
              {results.map((f) => (
                <li key={f.id}>
                  <button onClick={() => setPicked(f)}>
                    <span className="result-name">{f.name}{f.brand ? `, ${f.brand}` : ''}</span>
                    <span className="muted">
                      {isSmart(smart) ? servingLine(f) : `${f.per100g.kcal} calories per 100 g`} · {SOURCE_NAME[f.source]}
                      {foodCheck(f).checked && <span className="checked"> · ✓ Checked</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            {repeatError && <p className="error" role="alert">{repeatError}</p>}
            {usual && (
              <section className="recent usual" aria-label={`Your usual ${MEAL_NAMES[meal].toLowerCase()}`}>
                <h3>Your usual {MEAL_NAMES[meal].toLowerCase()}</h3>
                <ul>
                  {usual.entries.map((e) => (
                    <li key={e.id}>
                      <span className="result-name">{e.foodName}</span>
                      <span className="muted">
                        {amountLabel(e)} · {e.kcal} calories
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="muted">{usual.reason}</p>
                <button className="secondary" onClick={() => void addUsual()}>
                  Add {usual.entries.length === 1 ? 'it' : `all ${usual.entries.length}`} to {to}
                </button>
              </section>
            )}
            <FitsNow picks={fitsNow} onPick={setPicked} onAdd={(p) => addPick(p)} />
            <RecentList title="Often" items={offered.often} foods={recentFoodsById} onPick={setPicked} onRepeat={repeat} />
            <RecentList title="Recent" items={offered.recent} foods={recentFoodsById} onPick={setPicked} onRepeat={repeat} />
          </>
        )}
      </>
    )
  }

  return (
    <section className="sheet" aria-label={`Add food to ${to}`}>
      <header className="sheet-head">
        <h2>Add to {to}</h2>
        <button className="link" onClick={onClose}>Close</button>
      </header>
      <Suspense fallback={<p className="muted">Loading…</p>}>{body}</Suspense>
    </section>
  )
}

/** The speak button (T-194). The first time, it says who hears the audio. */
function Speak({ listen, onText }: { listen: Listen | null; onText: (t: string) => void }) {
  const [asking, setAsking] = useState(false)
  const [on, setOn] = useState<{ stop: () => void } | null>(null)
  const [error, setError] = useState<string | null>(null)
  if (!listen) return null
  const start = () => {
    setAsking(false)
    setError(null)
    markVoiceNoteSeen()
    // Some phones end or fail at once, before listen() returns.
    let over = false
    const end = () => {
      over = true
      setOn(null)
    }
    const handle = listen({
      onText,
      onEnd: end,
      onError: (why) => {
        end()
        setError(why === 'denied' ? 'Allow the microphone for this app in your phone settings.' : 'Couldn’t hear that. Try again, or type it.')
      },
    })
    if (!over) setOn(handle)
  }
  return (
    <>
      {on ? (
        <button className="secondary" onClick={() => on.stop()}>Listening… Stop</button>
      ) : (
        <button className="secondary" aria-label="Speak your food" onClick={() => (voiceNoteSeen() ? start() : setAsking(true))}>
          Speak
        </button>
      )}
      {asking && (
        <div className="note" role="dialog" aria-label="Before you speak">
          <p>Your phone turns your voice into words.</p>
          <p>On many phones, Google or Apple hears the sound to do this.</p>
          <p>We never get or keep the sound. We only see the words.</p>
          <p className="muted">Try: “2 roti, 1 katori dal and rice”.</p>
          <button className="primary" onClick={start}>Start speaking</button>{' '}
          <button className="link" onClick={() => setAsking(false)}>Cancel</button>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </>
  )
}

/** One serving's calories and protein, for smart search results. */
function servingLine(f: Food): string {
  const one = serving(f)
  return `${one.label}: ${one.kcal} calories, ${one.proteinG} g protein`
}

/** Suggestions for the calories and protein left today (T-190). Loads the
 * foods on the phone once, then works without the internet. */
function useFitsNow(index: FoodFinder | null, recent: LogEntry[] | null, left: { kcal: number; proteinG: number } | null, excluded?: Set<DietTag>): FitPick[] {
  const [foods, setFoods] = useState<Food[] | null>(null)
  const wanted = !!left && left.kcal >= MIN_KCAL_LEFT
  useEffect(() => {
    if (!wanted || !index?.pool) return
    let live = true
    index.pool().then(
      (f) => live && setFoods(f),
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [wanted, index])
  return useMemo(() => {
    if (!wanted || !foods || recent === null) return []
    const times = new Map<string, number>()
    for (const e of recent) times.set(e.foodId, (times.get(e.foodId) ?? 0) + 1)
    return whatFits({ kcalLeft: left!.kcal, proteinLeft: left!.proteinG, foods, times, excluded: excluded ?? new Set() })
  }, [wanted, foods, recent, left, excluded])
}

function FitsNow({ picks, onPick, onAdd }: { picks: FitPick[]; onPick: (f: Food) => void; onAdd: (p: FitPick) => void }) {
  if (!picks.length) return null
  return (
    <section className="recent" aria-label="What fits now">
      <h3>What fits now</h3>
      <ul>
        {picks.map((p) => (
          <li key={p.food.id}>
            <button className="recent-name" onClick={() => onPick(p.food)}>
              <span className="result-name">{p.food.name}</span>
              <span className="muted">
                {p.amount} · {p.kcal} calories · {p.proteinG} g protein
              </span>
              <span className="muted">{p.reason}</span>
            </button>
            <button className="again" aria-label={`Add ${p.food.name}`} onClick={() => onAdd(p)}>
              +
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Foods logged before, each with a one-tap "+" that logs the same amount
 * again. Tapping the name opens the amount screen when we know the food. */
function RecentList({
  title,
  items,
  foods,
  onPick,
  onRepeat,
}: {
  title: string
  items: RecentFood[]
  foods: Map<string, Food>
  onPick: (f: Food) => void
  onRepeat: (e: LogEntry) => Promise<void>
}) {
  if (!items.length) return null
  return (
    <section className="recent" aria-label={title}>
      <h3>{title}</h3>
      <ul>
        {items.map(({ entry: e, times }) => {
          const food = foods.get(e.foodId)
          const detail = `${amountLabel(e)} · ${e.kcal} calories${times > 1 ? ` · ${times} times` : ''}`
          return (
            <li key={e.id}>
              {food ? (
                <button className="recent-name" onClick={() => onPick(food)}>
                  <span className="result-name">{e.foodName}</span>
                  <span className="muted">{detail}</span>
                </button>
              ) : (
                <div className="recent-name">
                  <span className="result-name">{e.foodName}</span>
                  <span className="muted">{detail}</span>
                </div>
              )}
              <button className="again" aria-label={`Add ${e.foodName} again`} onClick={() => void onRepeat(e)}>
                +
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function QuickAdd({
  meal,
  target,
  date,
  onAdd,
  onBack,
}: {
  meal: Meal
  target: string
  date: string
  onAdd: (entry: NewLogEntry) => Promise<void>
  onBack: () => void
}) {
  const [form, setForm] = useState<QuickForm>(EMPTY_QUICK_FORM)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const field = (key: keyof QuickForm, label: string, mode: 'text' | 'decimal' = 'decimal') => (
    <label className="field">
      <span>{label}</span>
      <input aria-label={label} inputMode={mode} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  )

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    const entry = quickEntry(form, meal, date)
    if (typeof entry === 'string') return setError(entry)
    setError(null)
    setBusy(true)
    try {
      await onAdd(entry)
    } catch {
      setError('Couldn’t save. Check your connection and try again.')
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={add} aria-label="Quick add">
      <button type="button" className="link" onClick={onBack}>← Back to search</button>
      <h3>Quick add</h3>
      <p className="muted">Use this when you know the calories but not the food. A hotel meal is one example.</p>
      {field('name', 'What was it? (optional)', 'text')}
      {field('kcal', 'Calories')}
      <div className="three">
        {field('protein', 'Protein (g)')}
        {field('carbs', 'Carbs (g)')}
        {field('fat', 'Fat (g)')}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>Add to {target}</button>
    </form>
  )
}

/** What a shared food's line says (T-042b). */
const SHARED: Record<ShareStatus, string> = {
  private: '',
  waiting: 'Waiting for our check.',
  approved: 'Shared with everyone. Thank you!',
  rejected: 'Not shared.',
}

function MyFoods({
  foods,
  onPick,
  onRemove,
  onShare,
  onBack,
}: {
  foods: CustomFood[]
  onPick: (f: Food) => void
  onRemove: (id: string) => Promise<void>
  onShare?: (id: string, on: boolean) => Promise<void>
  onBack: () => void
}) {
  const [error, setError] = useState<string | null>(null)
  const share = async (id: string, on: boolean) => {
    setError(null)
    try {
      await onShare!(id, on)
    } catch (e) {
      setError(/food sharing is paused/.test(String((e as { message?: string })?.message)) ? 'Sharing is paused for now. Please try again later.' : 'Couldn’t save. Check your connection and try again.')
    }
  }
  const [confirming, setConfirming] = useState<string | null>(null)
  const remove = async (id: string) => {
    setError(null)
    try {
      await onRemove(id)
      setConfirming(null)
    } catch {
      setError('Couldn’t delete that. Try again.')
    }
  }
  return (
    <div>
      <button className="link" onClick={onBack}>← Back to search</button>
      <h3>My foods</h3>
      {error && <p className="error" role="alert">{error}</p>}
      {!foods.length && <p className="muted">Foods and recipes you create show up here.</p>}
      {onShare && foods.length > 0 && <p className="muted">Share a food so others can find it. We check it first, and your name is not shown.</p>}
      {confirming && <p className="muted">Deleting removes it from search. Days you already logged keep it.</p>}
      <ul className="recent">
        {foods.map((f) => (
          <li key={f.id}>
            <button className="recent-name" onClick={() => onPick(f)}>
              <span className="result-name">{f.name}{f.brand ? `, ${f.brand}` : ''}</span>
              <span className="muted">
                {f.per100g.kcal} calories per 100 g{f.recipe ? ' · recipe' : ''}
              </span>
            </button>
            {confirming === f.id ? (
              <span className="confirm">
                <button className="link danger" onClick={() => void remove(f.id)}>Delete</button>
                <button className="link" onClick={() => setConfirming(null)}>Keep</button>
              </span>
            ) : (
              <button className="link" aria-label={`Delete ${f.name}`} onClick={() => setConfirming(f.id)}>✕</button>
            )}
            {onShare && (
              <p className="muted share-line">
                {SHARED[f.share ?? 'private']}
                {f.share === 'rejected' && f.reviewNote ? ` ${f.reviewNote}` : ''}{' '}
                {(f.share ?? 'private') === 'private' || f.share === 'rejected' ? (
                  <button className="link" aria-label={`Share ${f.name}`} onClick={() => void share(f.id, true)}>
                    {f.share === 'rejected' ? 'Ask again' : 'Share with everyone'}
                  </button>
                ) : f.share === 'waiting' ? (
                  <button className="link" aria-label={`Stop sharing ${f.name}`} onClick={() => void share(f.id, false)}>Stop sharing</button>
                ) : null}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Amount({
  food,
  meal,
  target,
  date,
  onAdd,
  onBack,
  onReport,
  note = null,
}: {
  onReport?: (r: FoodReportInput) => Promise<void>
  food: Food
  meal: Meal
  target: string
  date: string
  onAdd: (entry: NewLogEntry) => Promise<void>
  onBack: () => void
  note?: string | null
}) {
  // Portion index, or -1 for grams. Dishes open on their first portion.
  const [unit, setUnit] = useState(food.portions.length ? 0 : -1)
  const [qty, setQty] = useState(food.portions.length ? '1' : '100')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const n = Number(qty)
  const grams = unit < 0 ? n : food.portions[unit].grams * n
  const valid = qty.trim() !== '' && grams > 0 && grams <= MAX_GRAMS
  const a = valid ? amountFor(food, grams) : null

  const changeUnit = (u: number) => {
    setUnit(u)
    setQty(u < 0 ? String(Math.round(grams > 0 ? grams : 100)) : '1')
  }

  const add = async () => {
    if (!valid) return
    setBusy(true)
    setError(null)
    try {
      await onAdd(entryFor(food, grams, meal, date))
    } catch {
      setError('Couldn’t save. Check your connection and try again.')
      setBusy(false)
    }
  }

  return (
    <div className="amount">
      <button className="link" onClick={onBack}>← Back to search</button>
      <h3>{food.name}{food.brand ? `, ${food.brand}` : ''}</h3>
      {note && <p className="info" role="note" aria-label="Non-veg-free day">{note}</p>}
      <div className="amount-row">
        <input
          aria-label="Amount"
          inputMode="decimal"
          value={qty}
          onChange={(e) => setQty(e.target.value.replace(',', '.'))}
        />
        <select aria-label="Unit" value={unit} onChange={(e) => changeUnit(Number(e.target.value))}>
          {food.portions.map((p, i) => (
            <option key={p.label} value={i}>{p.label}</option>
          ))}
          <option value={-1}>grams</option>
        </select>
      </div>
      <p className="muted">
        {STATE_HINT[food.state]}
        {unit >= 0 && valid ? ` · ${Math.round(grams)} g` : ''}
      </p>
      {!valid && <p className="error">Enter an amount between 1 and {MAX_GRAMS} g.</p>}
      {a && (
        <dl className="macros" aria-label="This amount">
          <div><dt>Calories</dt><dd>{a.kcal}</dd></div>
          <div><dt>Protein</dt><dd>{a.proteinG} g</dd></div>
          <div><dt>Carbs</dt><dd>{a.carbG} g</dd></div>
          <div><dt>Fat</dt><dd>{a.fatG} g</dd></div>
        </dl>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={!valid || busy} onClick={add}>
        Add to {target}
      </button>
      {food.source === 'openFoodFacts' && <p className="credit">{OFF_ATTRIBUTION}</p>}
      <p className="credit">{foodCheck(food).reason}</p>
      {onReport && food.source !== 'user' && <ReportFood food={food} onReport={onReport} />}
    </div>
  )
}

const PROBLEMS: [FoodReportInput['problem'], string][] = [
  ['numbers', 'Calories or numbers'],
  ['name', 'Name'],
  ['portions', 'Serving sizes'],
  ['other', 'Something else'],
]

/** "Report a mistake" on a food from our list (T-042b). */
function ReportFood({ food, onReport }: { food: Food; onReport: (r: FoodReportInput) => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [problem, setProblem] = useState<FoodReportInput['problem']>('numbers')
  const [note, setNote] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'failed'>('idle')
  if (state === 'sent') return <p role="status">Thank you. We will check it.</p>
  if (!open) return <button className="link" onClick={() => setOpen(true)}>Report a mistake</button>
  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setState('busy')
    try {
      await onReport({ foodId: food.id, foodName: food.name, problem, note: note.slice(0, 500) })
      setState('sent')
    } catch {
      setState('failed')
    }
  }
  return (
    <form className="form report-food" aria-label="Report a mistake" onSubmit={send}>
      <label className="field">
        <span>What looks wrong?</span>
        <select value={problem} onChange={(e) => setProblem(e.target.value as FoodReportInput['problem'])}>
          {PROBLEMS.map(([v, label]) => (
            <option key={v} value={v}>{label}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>More details (you can skip this)</span>
        <textarea maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {state === 'failed' && <p className="error" role="alert">Couldn’t send. Check your connection and try again.</p>}
      <button className="secondary" disabled={state === 'busy'}>Send report</button>
      <button type="button" className="link" onClick={() => setOpen(false)}>Cancel</button>
    </form>
  )
}
