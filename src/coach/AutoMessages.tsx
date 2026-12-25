import { useEffect, useState } from 'react'
import { checkNudge, fillName, NUDGE_RULES, withDefaults, type Nudge } from '../engine/coachNudges'
import type { CoachStore } from './store'

/** Automatic messages (T-287): the coach switches on a rule and can change its
 * words. The server sends them each morning, one a day at most. */
export function AutoMessages({ store }: { store: CoachStore }) {
  const [list, setList] = useState<Nudge[] | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    store.nudges?.().then((saved) => setList(withDefaults(saved)), () => setList(withDefaults([])))
  }, [store])

  if (!store.nudges || !store.saveNudge || !list) return null

  const save = async (n: Nudge) => {
    setError(null)
    try {
      await store.saveNudge!(n)
      setList((l) => l!.map((x) => (x.kind === n.kind ? n : x)))
      setEditing(null)
    } catch {
      setError('Couldn’t save. Check your connection.')
    }
  }

  return (
    <section className="auto-messages" aria-label="Automatic messages">
      <h3>Automatic messages</h3>
      <p className="muted">The app sends these for you at 10 am. A client gets one a day at most.</p>
      <ul className="nudge-list">
        {list.map((n) => {
          const rule = NUDGE_RULES.find((r) => r.kind === n.kind)!
          return (
            <li key={n.kind}>
              <label className="nudge-head">
                <span>
                  <strong>{rule.title}</strong>
                  <small className="muted">{rule.when}</small>
                </span>
                <input type="checkbox" role="switch" className="switch" checked={n.isOn} aria-label={rule.title} onChange={(e) => void save({ ...n, isOn: e.target.checked })} />
              </label>
              {editing === n.kind ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const problem = checkNudge(draft)
                    if (problem) return setError(problem)
                    void save({ ...n, body: draft.trim() })
                  }}
                >
                  <label className="field">
                    <span>Message. {'{name}'} becomes their first name.</span>
                    <textarea value={draft} maxLength={300} onChange={(e) => setDraft(e.target.value)} />
                  </label>
                  <div className="actions">
                    <button className="primary small">Save</button>
                    <button type="button" className="link" onClick={() => setEditing(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <p className="nudge-body">
                  “{fillName(n.body, 'Asha')}”{' '}
                  <button className="link" aria-label={`Change words for ${rule.title}`} onClick={() => { setDraft(n.body); setEditing(n.kind) }}>
                    Change
                  </button>
                </p>
              )}
            </li>
          )
        })}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
