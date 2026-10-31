// The Foods page (spec T-042b): foods people share, wrong-food reports,
// searches that found nothing, fixing our foods, and own exercises many
// people add. Every change asks for a reason and goes in the admin log.

import { useEffect, useState } from 'react'
import { adminError } from './service'
import type { FoodAdmin, FoodFix, FoodMiss, FoodProblem, FoodReport, PopularExercise, SharedFood } from './foodAdmin'
import { ReasonForm } from './ReasonForm'
import type { Food } from '../food/types'

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const PROBLEM: Record<FoodProblem, string> = { numbers: 'Calories or numbers', name: 'Name', portions: 'Serving sizes', other: 'Something else' }
const STATE = { raw: 'raw', cooked: 'cooked', asSold: 'as sold' } as const
const numbers = (p: { kcal: number; proteinG: number; carbG: number; fatG: number }) =>
  `${p.kcal} calories per 100 g. Protein ${p.proteinG} g, carbs ${p.carbG} g, fat ${p.fatG} g.`

type Asking = { kind: 'food'; id: string; approve: boolean } | { kind: 'report'; id: string; fixed: boolean }

function EditFood({ food, onSave, onCancel }: { food: Food; onSave: (fix: FoodFix, reason: string) => void; onCancel: () => void }) {
  const [fix, setFix] = useState({ name: food.name, kcal: String(food.per100g.kcal), proteinG: String(food.per100g.proteinG), carbG: String(food.per100g.carbG), fatG: String(food.per100g.fatG) })
  const field = (key: keyof typeof fix, label: string) => (
    <label>
      {label}
      <input inputMode={key === 'name' ? undefined : 'decimal'} value={fix[key]} onChange={(e) => setFix({ ...fix, [key]: e.target.value })} />
    </label>
  )
  return (
    <ReasonForm
      question={`Change ${food.name}? The log keeps the old numbers.`}
      button="Save food"
      onCancel={onCancel}
      onSave={(reason) => onSave({ name: fix.name.trim(), kcal: Number(fix.kcal), proteinG: Number(fix.proteinG), carbG: Number(fix.carbG), fatG: Number(fix.fatG) }, reason)}
    >
      {field('name', 'Name')}
      {field('kcal', 'Calories per 100 g')}
      {field('proteinG', 'Protein (g)')}
      {field('carbG', 'Carbs (g)')}
      {field('fatG', 'Fat (g)')}
    </ReasonForm>
  )
}

export function Foods({ food }: { food: FoodAdmin }) {
  const [queue, setQueue] = useState<SharedFood[] | null>(null)
  const [reports, setReports] = useState<FoodReport[] | null>(null)
  const [misses, setMisses] = useState<FoodMiss[] | null>(null)
  const [popular, setPopular] = useState<PopularExercise[] | null>(null)
  const [asking, setAsking] = useState<Asking | null>(null)
  const [q, setQ] = useState('')
  const [found, setFound] = useState<Food[] | null>(null)
  const [editing, setEditing] = useState<Food | null>(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  const fail = (e: unknown) => setError(adminError(e))
  const reload = () => {
    food.queue().then(setQueue, fail)
    food.reports().then(setReports, fail)
  }
  useEffect(() => {
    reload()
    food.misses().then(setMisses, fail)
    food.popularExercises().then(setPopular, fail)
  }, [food]) // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (work: () => Promise<void>, message: string) => {
    setError('')
    setDone('')
    try {
      await work()
      setAsking(null)
      setDone(message)
      reload()
      return true
    } catch (e) {
      fail(e)
      return false
    }
  }

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {done && <p role="status">{done}</p>}
      <section aria-label="Shared foods">
        <h3>Shared foods</h3>
        <p className="muted">Foods people asked to share. Approved ones show for everyone.</p>
        {queue === null ? (
          <p className="muted">Loading…</p>
        ) : queue.length === 0 ? (
          <p className="muted">No foods are waiting.</p>
        ) : (
          <ul className="requests">
            {queue.map((f) => (
              <li key={f.id}>
                <p>
                  <strong>{f.name}</strong>
                  {f.brand ? `, ${f.brand}` : ''} · {STATE[f.state]}
                  {f.isRecipe ? ' · recipe' : ''} · {day(f.sharedAt)}
                </p>
                <p>{numbers(f.per100g)}</p>
                {f.portions.length > 0 && <p className="muted">Portions: {f.portions.map((p) => `${p.label} ${p.grams} g`).join(', ')}</p>}
                {f.barcode && <p className="muted">Barcode {f.barcode}</p>}
                {asking?.kind === 'food' && asking.id === f.id ? (
                  <ReasonForm
                    question={asking.approve ? `Share ${f.name} with everyone?` : `Keep ${f.name} private?`}
                    label={asking.approve ? 'Reason' : 'Note for the person'}
                    button={asking.approve ? 'Approve' : 'Not approved'}
                    onCancel={() => setAsking(null)}
                    onSave={(why) => void act(() => food.review(f.id, asking.approve, why), asking.approve ? `${f.name} is now shared.` : `${f.name} stays private.`)}
                  />
                ) : (
                  <span className="actions">
                    <button className="secondary" onClick={() => setAsking({ kind: 'food', id: f.id, approve: true })}>Approve</button>
                    <button className="link" onClick={() => setAsking({ kind: 'food', id: f.id, approve: false })}>Not approved</button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Wrong-food reports">
        <h3>Wrong-food reports</h3>
        {reports === null ? (
          <p className="muted">Loading…</p>
        ) : reports.length === 0 ? (
          <p className="muted">No open reports.</p>
        ) : (
          <ul className="requests">
            {reports.map((r) => (
              <li key={r.id}>
                <p>
                  <strong>{r.foodName}</strong> · {PROBLEM[r.problem]} · {day(r.createdAt)}
                  {r.reporters > 1 ? ` · ${r.reporters} people` : ''}
                </p>
                {r.note && <p>{r.note}</p>}
                {asking?.kind === 'report' && asking.id === r.id ? (
                  <ReasonForm
                    question={asking.fixed ? `Mark the report on ${r.foodName} as fixed?` : `Close the report on ${r.foodName}?`}
                    button={asking.fixed ? 'Mark fixed' : 'Close report'}
                    onCancel={() => setAsking(null)}
                    onSave={(why) => void act(() => food.closeReport(r.id, asking.fixed, why), 'Report closed.')}
                  />
                ) : (
                  <span className="actions">
                    <button className="secondary" onClick={() => setAsking({ kind: 'report', id: r.id, fixed: true })}>Fixed</button>
                    <button className="link" onClick={() => setAsking({ kind: 'report', id: r.id, fixed: false })}>Nothing to fix</button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Fix a food">
        <h3>Fix a food</h3>
        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault()
            setEditing(null)
            food.search(q).then(setFound, fail)
          }}
        >
          <label>
            Food name
            <input value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <button className="secondary" disabled={q.trim().length < 2}>Find</button>
        </form>
        {editing ? (
          <EditFood
            food={editing}
            onCancel={() => setEditing(null)}
            onSave={(fix, why) =>
              void act(() => food.edit(editing.id, fix, why), `${fix.name} is saved.`).then((ok) => {
                if (ok) {
                  setEditing(null)
                  setFound(null)
                }
              })
            }
          />
        ) : (
          found && (found.length === 0 ? (
            <p className="muted">None of our foods match. Open Food Facts packs can’t be changed here.</p>
          ) : (
            <ul className="requests">
              {found.map((f) => (
                <li key={f.id}>
                  <p>
                    <strong>{f.name}</strong>
                    {f.brand ? `, ${f.brand}` : ''}
                  </p>
                  <p className="muted">{numbers(f.per100g)}</p>
                  <button className="link" aria-label={`Change ${f.name}`} onClick={() => setEditing(f)}>Change</button>
                </li>
              ))}
            </ul>
          ))
        )}
      </section>

      <section aria-label="Searches that found nothing">
        <h3>Searches that found nothing</h3>
        <p className="muted">From the last 30 days. Words only, never who searched.</p>
        {misses === null ? (
          <p className="muted">Loading…</p>
        ) : misses.length === 0 ? (
          <p className="muted">Every search found something.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th scope="col">Search</th>
                <th scope="col">Times</th>
                <th scope="col">Last</th>
              </tr>
            </thead>
            <tbody>
              {misses.map((m) => (
                <tr key={m.q}>
                  <td>{m.q}</td>
                  <td>{m.times}</td>
                  <td>{day(m.lastAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section aria-label="Popular own exercises">
        <h3>Popular own exercises</h3>
        <p className="muted">Exercises 3 or more people added themselves. Maybe add them to the list.</p>
        {popular === null ? (
          <p className="muted">Loading…</p>
        ) : popular.length === 0 ? (
          <p className="muted">None yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th scope="col">Exercise</th>
                <th scope="col">People</th>
              </tr>
            </thead>
            <tbody>
              {popular.map((p) => (
                <tr key={p.name}>
                  <td>{p.name}</td>
                  <td>{p.people}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}
