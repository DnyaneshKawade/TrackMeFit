import { useEffect, useState } from 'react'
import { localDate } from '../log/types'
import type { BoardRow, CoachStore } from './store'

const daysText = (n: number) => `${n} habit ${n === 1 ? 'day' : 'days'}`

function Board({ rows }: { rows: BoardRow[] }) {
  if (rows.length === 0) return <p className="muted">No one is on the board yet.</p>
  return (
    <ol className="group-board">
      {rows.map((r, i) => (
        <li key={`${r.firstName}-${i}`} className={r.isMe ? 'me' : ''} aria-label={`${i + 1}. ${r.isMe ? 'You' : r.firstName}: ${daysText(r.days)}`}>
          <span>
            {i + 1}. {r.isMe ? 'You' : r.firstName}
          </span>
          <strong>{daysText(r.days)}</strong>
        </li>
      ))}
    </ol>
  )
}

/** For a client: join the coach's group board, see how the group is doing (T-290). */
export function GroupBoard({ store, linkId, today = localDate() }: { store: CoachStore; linkId: string; today?: string }) {
  const [on, setOn] = useState<boolean | null>(null)
  const [rows, setRows] = useState<BoardRow[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    store.inGroup?.(linkId).then(setOn, () => setOn(false))
  }, [store, linkId])
  useEffect(() => {
    if (on) store.groupBoard?.(today).then(setRows, () => setRows([]))
    else setRows([])
  }, [store, on, today])

  if (!store.inGroup || !store.setInGroup || !store.groupBoard || on === null) return null

  const toggle = async (next: boolean) => {
    setError(null)
    try {
      await store.setInGroup!(linkId, next)
      setOn(next)
    } catch {
      setError('Couldn’t save. Check your connection.')
    }
  }

  return (
    <section className="group" aria-label="Group board">
      <label className="switch-row">
        <span>
          <strong>Group board</strong>
          <span className="switch-what muted">Your coach’s clients, by habit days this week. Only first names show. Never your weight.</span>
        </span>
        <input type="checkbox" role="switch" className="switch" aria-label="Join the group board" checked={on} onChange={(e) => void toggle(e.target.checked)} />
      </label>
      {on && <Board rows={rows} />}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

/** For the coach: the board of clients who joined. */
export function CoachGroupBoard({ store, today = localDate() }: { store: CoachStore; today?: string }) {
  const [rows, setRows] = useState<BoardRow[] | null>(null)
  useEffect(() => {
    store.groupBoard?.(today).then(setRows, () => setRows(null))
  }, [store, today])
  if (!store.groupBoard || !rows) return null
  return (
    <section className="group" aria-label="Group board">
      <h3>Group board</h3>
      <p className="muted">Clients who chose to join, by habit days this week.</p>
      <Board rows={rows} />
    </section>
  )
}
