import { useState } from 'react'
import { carbsFromRest, checkTarget, macroMismatch, type MacroKey, type TargetValues } from './types'

type Field = MacroKey
const FIELDS: { key: Field; label: string; unit: string }[] = [
  { key: 'kcal', label: 'Calories', unit: '' },
  { key: 'proteinG', label: 'Protein', unit: 'g' },
  { key: 'carbG', label: 'Carbs', unit: 'g' },
  { key: 'fatG', label: 'Fat', unit: 'g' },
]

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const toNum = (s: string) => (s.trim() === '' ? undefined : Number(s))

export function TargetsForm({
  initial,
  fromPlan,
  onSave,
  onCancel,
}: {
  initial: TargetValues | null
  /** The saved meal plan's totals, to copy into the boxes (T-201). */
  fromPlan?: Pick<TargetValues, MacroKey> | null
  onSave: (v: TargetValues) => Promise<void>
  onCancel: () => void
}) {
  const [text, setText] = useState<Record<Field, string>>(() => ({
    kcal: initial ? String(initial.kcal) : '',
    proteinG: initial ? String(initial.proteinG) : '',
    carbG: initial ? String(initial.carbG) : '',
    fatG: initial ? String(initial.fatG) : '',
  }))
  // Opt-in (T-047): more on training days, less on rest days.
  const [days, setDays] = useState<Set<number>>(() => new Set(initial?.trainingDays ?? []))
  const [split, setSplit] = useState(() => !!initial?.trainingDays?.length)
  const flipDay = (d: number) =>
    setDays((now) => {
      const next = new Set(now)
      if (next.has(d)) next.delete(d)
      else next.add(d)
      return next
    })
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const values = Object.fromEntries(FIELDS.map((f) => [f.key, toNum(text[f.key])])) as Partial<TargetValues>
  const complete = FIELDS.every((f) => values[f.key] !== undefined && !Number.isNaN(values[f.key]))
  const note = complete ? macroMismatch(values as TargetValues) : null
  const canFill = [values.kcal, values.proteinG, values.fatG].every((n) => n !== undefined && !Number.isNaN(n))

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const found = checkTarget(values)
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    setFormError(null)
    try {
      const trainingDays = split ? [...days].sort() : []
      await onSave({ ...(values as TargetValues), ...(trainingDays.length ? { trainingDays } : {}) })
    } catch {
      setFormError('Couldn’t save. Check your connection and try again.')
      setBusy(false)
    }
  }

  return (
    <form className="targets" onSubmit={save} noValidate>
      <header className="sheet-head">
        <h2>Daily targets</h2>
        <button type="button" className="link" onClick={onCancel}>Close</button>
      </header>
      <p className="muted">Enter what you or your coach decided. New targets start today; earlier days keep theirs.</p>
      {FIELDS.map((f) => (
        <label key={f.key} className="target-field">
          <span>{f.label}</span>
          <span className="target-input">
            <input
              aria-label={f.label}
              inputMode="numeric"
              value={text[f.key]}
              onChange={(e) => setText({ ...text, [f.key]: e.target.value })}
            />
            <span className="muted">{f.unit}</span>
          </span>
          {errors[f.key] && <small className="error">{errors[f.key]}</small>}
        </label>
      ))}
      {fromPlan && fromPlan.kcal > 0 && (
        <button
          type="button"
          className="link"
          onClick={() => setText(Object.fromEntries(FIELDS.map((f) => [f.key, String(Math.round(fromPlan[f.key]))])) as Record<Field, string>)}
        >
          Copy from my meal plan
        </button>
      )}
      <button
        type="button"
        className="link"
        disabled={!canFill}
        onClick={() => setText({ ...text, carbG: String(carbsFromRest(values.kcal!, values.proteinG!, values.fatG!)) })}
      >
        Fill carbs from the calories left
      </button>
      {note && <p className="muted" role="note">{note}</p>}
      <label className="pain">
        <input type="checkbox" checked={split} onChange={(e) => setSplit(e.target.checked)} /> Eat more on training days
      </label>
      {split && (
        <>
          <div className="choice" role="group" aria-label="Training days">
            {WEEKDAYS.map((d, i) => (
              <button key={d} type="button" aria-pressed={days.has(i)} onClick={() => flipDay(i)}>{d}</button>
            ))}
          </div>
          <p className="muted">Training days get 10% more calories, from carbs. Rest days get a bit less. Your week adds up the same.</p>
        </>
      )}
      {formError && <p className="error" role="alert">{formError}</p>}
      <button className="primary" type="submit" disabled={busy}>Save targets</button>
    </form>
  )
}
