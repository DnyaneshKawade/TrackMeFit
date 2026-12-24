// The Questions page (spec T-245): what people asked in the Ask box that no
// card answered, grouped, most asked first. Clear a group once a card covers it.

import { useEffect, useMemo, useState } from 'react'
import { groupMisses } from '../ask/missGroups'
import { adminError, type AdminService, type AskMissRow } from './service'

const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export function Questions({ service }: { service: AdminService }) {
  const [rows, setRows] = useState<AskMissRow[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  useEffect(() => {
    service.askMisses().then(setRows, (e) => setError(adminError(e)))
  }, [service])
  const groups = useMemo(() => (rows ? groupMisses(rows) : null), [rows])

  const clear = async (key: string, ids: number[]) => {
    setError('')
    setBusy(key)
    try {
      await service.clearAskMisses(ids)
      const gone = new Set(ids)
      setRows((old) => (old ?? []).filter((r) => !gone.has(r.id)))
    } catch (e) {
      setError(adminError(e))
    } finally {
      setBusy('')
    }
  }

  return (
    <section aria-label="Questions with no answer">
      <h3>Questions with no answer</h3>
      <p className="muted">What people asked in the Ask box that no card answered. No names are kept.</p>
      <p className="muted">Write a card for the top ones, then clear them.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {groups === null ? (
        !error && <p className="muted">Loading…</p>
      ) : groups.length === 0 ? (
        <p className="muted">No questions waiting.</p>
      ) : (
        <ul className="requests" aria-label="Unanswered questions">
          {groups.map((g) => (
            <li key={g.key}>
              <p>
                <strong>{g.question}</strong>
              </p>
              <p className="muted">
                Asked {g.count === 1 ? 'once' : `${g.count} times`} · last on {day(g.lastAsked)}
              </p>
              <button className="secondary" disabled={busy === g.key} aria-label={`Clear "${g.question}"`} onClick={() => void clear(g.key, g.ids)}>
                Clear
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
