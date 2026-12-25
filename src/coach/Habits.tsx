import { useEffect, useState } from 'react'
import { checkHabit, habitLine, streak, MAX_HABIT_TEXT, type Habit } from '../engine/habits'
import { localDate, shiftDate } from '../log/types'
import type { CoachStore } from './store'

/** Habits (T-289): the coach sets up to 3 small daily habits for a client. */
export function CoachHabits({ store, linkId, today = localDate() }: { store: CoachStore; linkId: string; today?: string }) {
  const [list, setList] = useState<Habit[] | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    store.habits?.(linkId, shiftDate(today, -30)).then(setList, () => setList([]))
  }, [store, linkId, today])

  if (!store.habits || !store.addHabit || !store.removeHabit || !list) return null

  const add = async () => {
    const problem = checkHabit(draft, list.length)
    if (problem) return setError(problem)
    setError(null)
    try {
      const h = await store.addHabit!(linkId, draft)
      setList([...list, h])
      setDraft('')
    } catch {
      setError('Couldn’t save. Check your connection.')
    }
  }
  const remove = async (id: string) => {
    try {
      await store.removeHabit!(id)
      setList(list.filter((h) => h.id !== id))
    } catch {
      setError('Couldn’t remove. Check your connection.')
    }
  }

  return (
    <section className="habits" aria-label="Habits">
      <h3>Habits</h3>
      <p className="muted">Up to 3 small things to do each day. Your client ticks them.</p>
      {list.length > 0 && (
        <ul className="habit-list">
          {list.map((h) => {
            const line = habitLine(h, today)
            return (
              <li key={h.id} className={line.good ? 'good' : 'watch'} aria-label={`${h.body}: ${line.text}`}>
                <span>
                  <strong>{h.body}</strong>
                  <small>{line.text}</small>
                </span>
                <button className="link" aria-label={`Remove ${h.body}`} onClick={() => void remove(h.id)}>
                  Remove
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {list.length < 3 && (
        <form
          className="habit-add"
          onSubmit={(e) => {
            e.preventDefault()
            void add()
          }}
        >
          <input aria-label="New habit" placeholder="Like: walk 20 minutes" value={draft} maxLength={MAX_HABIT_TEXT} onChange={(e) => setDraft(e.target.value)} />
          <button className="primary small">Add</button>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

/** The client's habits from their coach, ticked once a day. */
export function MyHabits({ store, linkId, today = localDate() }: { store: CoachStore; linkId: string; today?: string }) {
  const [list, setList] = useState<Habit[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    store.habits?.(linkId, shiftDate(today, -30)).then(setList, () => setList([]))
  }, [store, linkId, today])

  if (!store.habits || !store.tickHabit || !list || list.length === 0) return null

  const toggle = async (h: Habit, done: boolean) => {
    setError(null)
    const next = done ? [...h.done, today] : h.done.filter((d) => d !== today)
    setList((l) => l!.map((x) => (x.id === h.id ? { ...x, done: next } : x)))
    try {
      await store.tickHabit!(h.id, today, done)
    } catch {
      setList((l) => l!.map((x) => (x.id === h.id ? h : x)))
      setError('Couldn’t save. Check your connection.')
    }
  }

  return (
    <section className="habits" aria-label="Your habits">
      <h3>Your habits today</h3>
      <ul className="habit-list">
        {list.map((h) => {
          const done = h.done.includes(today)
          const run = streak(h.done, today)
          return (
            <li key={h.id} className={done ? 'good' : ''}>
              <label className="habit-tick">
                <input type="checkbox" checked={done} onChange={(e) => void toggle(h, e.target.checked)} />
                {h.body}
              </label>
              <small>{run > 0 ? `${run} ${run === 1 ? 'day' : 'days'} in a row` : 'Start today'}</small>
            </li>
          )
        })}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
