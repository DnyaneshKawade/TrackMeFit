// The owners' Today page (spec T-042c): today's numbers, and people to check
// on (T-042c4). Owners can email the person or pause their coach.

import { useEffect, useState } from 'react'
import { adminError, type AdminService, type SafetyAlert, type SwitchKey, type Switches, type TodayCounts } from './service'
import { ReasonForm } from './ReasonForm'
import { FEATURES } from '../features'

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
/** Free plan limits on Supabase. */
const FREE_DATABASE_MB = 500
const FREE_FILES_MB = 1024

/** What each alert says, in plain words. */
export function alertText(a: SafetyAlert): string[] {
  if (a.kind === 'low target') return [`${a.coach ?? 'Someone'} set ${a.person}’s target to ${a.kcal} calories.`, 'Our lowest is 1,200 calories.']
  if (a.kind === 'fast loss')
    return [`${a.person} lost about ${a.weeklyLoss}% a week for 3 weeks.`, 'Safe is up to 1% a week.', ...(a.coach ? [`Their coach is ${a.coach}.`] : [])]
  return [`${a.person} is ${a.age} and joined on ${day(a.since)}.`, a.parentOk ? 'A parent said yes.' : 'No parent has said yes yet.']
}

const TITLE: Record<SafetyAlert['kind'], string> = { 'low target': 'Very low target', 'fast loss': 'Losing fast', 'under 18': 'Under 18' }

/** A switch's name as owners read it. */
const labelOf = (key: SwitchKey) =>
  key === 'new sign-ups' ? 'New sign-ups' : key === 'food sharing' ? 'Food sharing' : FEATURES.find((f) => `feature:${f.key}` === key)!.name

type Change = { kind: 'switch'; key: SwitchKey; on: boolean } | { kind: 'banner'; text: string }

/** New sign-ups, food sharing and the banner (T-042c5). */
function SwitchPanel({ service, onError, onDone }: { service: AdminService; onError: (e: unknown) => void; onDone: (m: string) => void }) {
  const [s, setS] = useState<Switches | null>(null)
  const [change, setChange] = useState<Change | null>(null)
  const [text, setText] = useState('')
  useEffect(() => {
    service.switches().then((x) => {
      setS(x)
      setText(x.banner)
    }, onError)
  }, [service]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!s) return null
  const save = async (reason: string) => {
    try {
      if (change!.kind === 'switch') {
        await service.setSwitch(change!.key, change!.on, reason)
        const key = change!.key
        const on = change!.on
        if (key === 'new sign-ups') setS({ ...s, signUps: on })
        else if (key === 'food sharing') setS({ ...s, foodSharing: on })
        else setS({ ...s, features: { ...s.features, [key.slice('feature:'.length)]: on } })
        onDone(`${labelOf(key)} ${on ? 'on' : 'off'}.`)
      } else {
        await service.setBanner(change!.text, reason)
        setS({ ...s, banner: change!.text.trim() })
        onDone(change!.text.trim() ? 'Banner saved.' : 'Banner removed.')
      }
      setChange(null)
    } catch (e) {
      onError(e)
    }
  }
  const row = (key: SwitchKey, label: string, on: boolean) => (
    <p>
      {label}: <strong>{on ? 'On' : 'Off'}</strong>{' '}
      <button className="link" onClick={() => setChange({ kind: 'switch', key, on: !on })}>
        Turn {on ? 'off' : 'on'}
      </button>
    </p>
  )
  return (
    <section aria-label="Switches">
      <h3>Switches</h3>
      {row('new sign-ups', 'New sign-ups', s.signUps)}
      {row('food sharing', 'Food sharing', s.foodSharing)}
      <h4>Features</h4>
      <p className="muted">An off feature is hidden. The server refuses it too.</p>
      {FEATURES.map((f) => (
        <div key={f.key}>
          {row(`feature:${f.key}`, f.name, s.features[f.key])}
          <p className="muted">{f.what}</p>
        </div>
      ))}
      <form
        className="search"
        aria-label="Banner"
        onSubmit={(e) => {
          e.preventDefault()
          setChange({ kind: 'banner', text })
        }}
      >
        <label>
          Banner for everyone
          <input maxLength={160} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <button className="secondary" disabled={text.trim() === s.banner}>Save banner</button>
      </form>
      {change && (
        <ReasonForm
          question={change.kind === 'banner' ? (change.text.trim() ? 'Show this banner to everyone?' : 'Remove the banner?') : `Turn ${labelOf(change.key).toLowerCase()} ${change.on ? 'on' : 'off'}?`}
          button="Save"
          onCancel={() => setChange(null)}
          onSave={(r) => void save(r)}
        />
      )}
    </section>
  )
}

export function Today({ service }: { service: AdminService }) {
  const [counts, setCounts] = useState<TodayCounts | null>(null)
  const [alerts, setAlerts] = useState<SafetyAlert[] | null>(null)
  const [pausing, setPausing] = useState<SafetyAlert | null>(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  useEffect(() => {
    service.today().then(setCounts, (e) => setError(adminError(e)))
    service.safetyAlerts().then(setAlerts, (e) => setError(adminError(e)))
  }, [service])

  const pause = async (a: SafetyAlert, reason: string) => {
    setError('')
    try {
      await service.decideCoach(a.coachId!, 'pause', reason)
      setPausing(null)
      setDone(`${a.coach} is paused.`)
    } catch (e) {
      setError(adminError(e))
    }
  }

  const rows: [string, string][] = counts
    ? [
        ['Joined today', `${counts.joinedToday}`],
        ['Joined this week', `${counts.joinedWeek}`],
        ['Active today', `${counts.activeToday}`],
        ['Active this week', `${counts.activeWeek}`],
        ['Coaches waiting', `${counts.coachesWaiting}`],
        ['Open requests', `${counts.openRequests}`],
        ['Food reports', `${counts.openFoodReports}`],
        ['Shared foods to check', `${counts.foodsWaiting}`],
        ['Database', `${counts.databaseMb} of ${FREE_DATABASE_MB} MB`],
        ['Files', `${counts.filesMb} of ${FREE_FILES_MB} MB`],
      ]
    : []

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {done && <p role="status">{done}</p>}
      <section aria-label="Today">
        <h3>Today</h3>
        <p className="muted">Active means food, a workout or a weight logged.</p>
        {counts === null ? (
          !error && <p className="muted">Loading…</p>
        ) : (
          <dl className="today-counts">
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
      <SwitchPanel service={service} onError={(e) => setError(adminError(e))} onDone={setDone} />
      <section aria-label="Safety alerts">
        <h3>Safety alerts</h3>
        <p className="muted">People to check on. Contact them, or pause their coach.</p>
        {alerts === null ? (
          <p className="muted">Loading…</p>
        ) : alerts.length === 0 ? (
          <p className="muted">Nobody needs a check now.</p>
        ) : (
          <ul className="requests">
            {alerts.map((a) => (
              <li key={`${a.kind}:${a.personId}`}>
                <p>
                  <strong>{TITLE[a.kind]}</strong>
                </p>
                {alertText(a).map((line) => (
                  <p key={line}>{line}</p>
                ))}
                {pausing === a ? (
                  <ReasonForm question={`Pause ${a.coach}? They can't see clients until you end it.`} button="Pause coach" onCancel={() => setPausing(null)} onSave={(r) => void pause(a, r)} />
                ) : (
                  <span className="actions">
                    <a className="secondary" href={`mailto:${a.email}`}>Email {a.person}</a>
                    {a.coachId && (
                      <button className="link" onClick={() => setPausing(a)}>
                        Pause {a.coach}
                      </button>
                    )}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
