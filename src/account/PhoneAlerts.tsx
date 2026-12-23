// Phone alerts in Me (spec T-163): three switches, all off until the person
// turns one on. Turning one on asks the phone for permission first.

import { useEffect, useState } from 'react'
import type { AlertKind, AlertSwitches } from '../engine/alerts'
import type { AlertStore, PushResult } from '../settings/alerts'
import { useFeature } from '../features'

const KINDS: { kind: AlertKind; label: string; when: string }[] = [
  { kind: 'food', label: 'Food reminder', when: 'At your log time, if nothing is logged.' },
  { kind: 'weekly', label: 'Weekly check', when: 'On check day, at 10 am.' },
  { kind: 'coach', label: 'Coach messages', when: 'When your coach writes to you.' },
]

function PhoneAlertsShown({ store, enable }: { store: AlertStore; enable: () => Promise<PushResult> }) {
  const [on, setOn] = useState<AlertSwitches | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    store.switches().then(
      (s) => live && setOn(s),
      () => live && setNote('Couldn’t load your alerts. Check your connection.'),
    )
    return () => {
      live = false
    }
  }, [store])

  const flip = async (kind: AlertKind) => {
    if (!on || busy) return
    const next = { ...on, [kind]: !on[kind] }
    setBusy(true)
    setNote(null)
    try {
      if (next[kind]) {
        const r = await enable()
        if (!r.ok) {
          setNote(r.why)
          return
        }
        await store.addPhone(r.address)
      }
      await store.saveSwitches(next)
      setOn(next)
    } catch {
      setNote('Couldn’t save. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-label="Phone alerts">
      <h3>Phone alerts</h3>
      {on && (
        <ul className="alert-switches">
          {KINDS.map((k) => (
            <li key={k.kind}>
              <label className="switch-row">
                <span>
                  {k.label}
                  <span className="muted switch-what"> {k.when}</span>
                </span>
                <input type="checkbox" role="switch" className="switch" aria-label={k.label} checked={on[k.kind]} disabled={busy} onChange={() => void flip(k.kind)} />
              </label>
            </li>
          ))}
        </ul>
      )}
      {note && <p role="alert">{note}</p>}
      <p className="muted">Two alerts a day at most. None from 10 pm to 8 am.</p>
    </section>
  )
}

/** Hidden while owners have "phone alerts" switched off (T-187). */
export function PhoneAlerts(props: Parameters<typeof PhoneAlertsShown>[0]) {
  return useFeature('phone alerts') ? <PhoneAlertsShown {...props} /> : null
}
