// One-line meal (spec T-190): each food the person typed, matched on the
// phone, with its amount to check before one tap logs them all.

import { useEffect, useMemo, useState } from 'react'
import type { FoodFinder } from '../food/finder'
import { amountOf, plainDishFor, rankForLine, type LineItem } from '../food/mealLine'
import { createSearchIndex, searchFoods } from '../food/search'
import { amountFor, type Food } from '../food/types'

/** The most foods one line can add at once. */
const MAX_ITEMS = 12
/** Other matches offered for each part. */
const CHOICES = 5

interface Row {
  item: LineItem
  choices: Food[]
  /** Index into choices; -1 when the person left it out. */
  chosen: number
  count: string
}

export function MealLine({
  items,
  finder,
  target,
  onLog,
  onBack,
}: {
  items: LineItem[]
  finder: FoodFinder | null
  target: string
  onLog: (entries: { food: Food; grams: number }[]) => Promise<void>
  onBack: () => void
}) {
  const [foods, setFoods] = useState<Food[] | null>(null)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // All foods load once; every part is then matched on the phone.
  useEffect(() => {
    if (!finder?.pool) return setFoods([])
    let live = true
    finder.pool().then(
      (f) => live && setFoods(f),
      () => live && setFoods([]),
    )
    return () => {
      live = false
    }
  }, [finder])
  const index = useMemo(() => (foods ? createSearchIndex(foods) : null), [foods])
  useEffect(() => {
    if (!index) return
    setRows(
      items.slice(0, MAX_ITEMS).map((item) => {
        const plain = plainDishFor(item)
        const found = searchFoods(index, item.words, CHOICES * 2)
        // The everyday dish ("steamed rice" for "rice") is always a choice.
        if (plain) for (const f of searchFoods(index, plain, 1)) if (!found.some((x) => x.id === f.id)) found.push(f)
        const choices = rankForLine(found, item).slice(0, CHOICES)
        return { item, choices, chosen: choices.length ? 0 : -1, count: String(item.count) }
      }),
    )
  }, [index, items])

  if (!rows) return <p className="muted">Reading your meal…</p>

  const lines = rows.map((r) => {
    const food = r.chosen >= 0 ? r.choices[r.chosen] : null
    const count = Number(r.count.replace(',', '.'))
    const ok = count > 0 && count <= 1000
    const amount = food && ok ? amountOf({ ...r.item, count }, food) : null
    return { r, food, amount, values: food && amount ? amountFor(food, amount.grams) : null }
  })
  const ready = lines.filter((l) => l.food && l.amount && l.values)
  const total = ready.reduce((s, l) => s + l.values!.kcal, 0)
  const set = (i: number, change: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...change } : r)))

  const log = async () => {
    setError(null)
    setBusy(true)
    try {
      await onLog(ready.map((l) => ({ food: l.food!, grams: l.amount!.grams })))
    } catch {
      setError('Couldn’t save. Check your connection and try again.')
      setBusy(false)
    }
  }

  return (
    <section className="form" aria-label="Your meal">
      <button type="button" className="link" onClick={onBack}>← Back to search</button>
      <h3>Check your meal</h3>
      <p className="muted">We matched each food. Change any that look wrong.</p>
      {items.length > MAX_ITEMS && <p className="muted">We read the first {MAX_ITEMS} foods.</p>}
      <ul className="meal-line-items">
        {lines.map(({ r, food, amount, values }, i) => (
          <li key={i}>
            <p className="result-name">“{r.item.said}”</p>
            {r.choices.length === 0 ? (
              <p className="muted">No match. Search for it on its own.</p>
            ) : (
              <>
                <label className="field">
                  <span>Food</span>
                  <select aria-label={`Food for ${r.item.said}`} value={r.chosen} onChange={(e) => set(i, { chosen: Number(e.target.value) })}>
                    {r.choices.map((f, j) => (
                      <option key={f.id} value={j}>
                        {f.name}{f.brand ? `, ${f.brand}` : ''}
                      </option>
                    ))}
                    <option value={-1}>Leave this out</option>
                  </select>
                </label>
                {food && (
                  <label className="field">
                    <span>How many{r.item.unit ? ` (${r.item.unit})` : ''}</span>
                    <input aria-label={`How many for ${r.item.said}`} inputMode="decimal" value={r.count} onChange={(e) => set(i, { count: e.target.value })} />
                  </label>
                )}
                {food && amount && values && (
                  <p className="muted">
                    {amount.how} = {amount.grams} g · {values.kcal} calories · {values.proteinG} g protein
                  </p>
                )}
                {food && amount?.check && <p className="muted">Please check this amount. We guessed it.</p>}
              </>
            )}
          </li>
        ))}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy || ready.length === 0} onClick={() => void log()}>
        Add {ready.length} {ready.length === 1 ? 'food' : 'foods'} to {target} ({total} calories)
      </button>
    </section>
  )
}
