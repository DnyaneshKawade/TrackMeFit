import { useEffect, useState } from 'react'
import type { CoachAdvice } from '../engine/coach'
import { EVIDENCE, SURE_WORD, type EvidenceId } from '../engine/evidence'
import { CheckInForm, CheckInView } from './CheckIn'
import { weekLabel, weekStart, type Answers, type CheckIn, type CheckInStore } from './checkIns'
import { adviceFrom, type CoachData } from './weekCoach'
import { sleepLink } from '../engine/sleepLink'

/** "Why?" under a coach decision: what the studies say and how sure (T-230). */
export function WhyCard({ advice, evidence }: { advice?: CoachAdvice; evidence?: EvidenceId }) {
  const e = EVIDENCE[evidence ?? advice!.evidence]
  return (
    <details className="coach-why">
      <summary>Why?</summary>
      <ul>
        {e.says.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="muted">How sure: {SURE_WORD[e.sure]}</p>
      <p className="muted">Studies: {e.studies.join(', ')}</p>
    </details>
  )
}

/** The weekly check and the app's coach on Progress, for everyone (T-230).
 * A person with a coach also sends the check to them and sees the reply. */
export function WeeklyCoach({
  store,
  linked = false,
  load,
  onMoreCalories,
  today,
}: {
  store: CheckInStore
  /** A human coach reads the check too. */
  linked?: boolean
  /** Weigh-ins, food and workouts for the week, read once. */
  load: () => Promise<Omit<CoachData, 'checks' | 'today'>>
  /** "Slow down": adds 150 calories to the target, after a tap. */
  onMoreCalories?: () => Promise<void>
  today: string
}) {
  const [list, setList] = useState<CheckIn[] | null>(null)
  const [data, setData] = useState<Omit<CoachData, 'checks' | 'today'> | null>(null)
  const [started, setStarted] = useState(false)
  const [editing, setEditing] = useState(false)
  const [added, setAdded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const monday = weekStart(today)

  useEffect(() => {
    let live = true
    store.list(5).then(
      (l) => live && setList(l),
      () => {
        if (!live) return
        setList([])
        setError('Couldn’t load your weekly check. Check your connection.')
      },
    )
    load().then(
      (d) => live && setData(d),
      () => live && setData({ weighIns: [], food: [], workouts: [], goal: null, plannedDays: null }),
    )
    return () => {
      live = false
    }
  }, [store, load])

  if (list === null) return null
  const now = list.find((c) => c.weekStart === monday)
  const earlier = list.filter((c) => c.weekStart !== monday).slice(0, 4)
  const advice = now && data ? adviceFrom({ ...data, checks: list, today }) : null
  // Something the person may not see: poor sleep and hunger (T-270).
  const link = now ? sleepLink(list) : null

  const save = async (a: Answers) => {
    const saved = await store.save(monday, a)
    setList([saved, ...list.filter((c) => c.weekStart !== monday)])
    setEditing(false)
  }

  const more = async () => {
    try {
      await onMoreCalories!()
      setAdded(true)
    } catch {
      setError('Couldn’t change your target. Check your connection.')
    }
  }

  return (
    <section aria-label="Weekly check" className="check-in weekly-coach">
      {!now && !editing && !started ? (
        // A warm tile with one Start button, like template page 15.
        <div className="weekly-tile tile-amber">
          <span>
            <small className="muted">Six quick taps</small>
            <h3>Your weekly check</h3>
            <span className="muted">{linked ? 'Your coach sees it.' : 'The app then suggests one change.'}</span>
          </span>
          <button className="start-pill" onClick={() => setStarted(true)}>Start</button>
        </div>
      ) : (
        <h3>Your weekly check</h3>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {!now && !editing && !started ? null : !now || editing ? (
        <>
          <p className="muted">{linked ? 'Tell your coach and the app how this week went.' : 'Six quick taps. Then the app suggests one change.'}</p>
          <CheckInForm initial={now ?? {}} onSave={save} onCancel={editing ? () => setEditing(false) : undefined} forCoach={linked} />
        </>
      ) : (
        <>
          {advice && (
            <article className="coach-advice" aria-label="This week’s change">
              <h4>{advice.title}</h4>
              <p>{advice.reason}</p>
              {advice.kind === 'slow-down' && onMoreCalories && (
                added ? <p className="muted">Done. Your target is 150 calories higher.</p> : <button className="primary" onClick={() => void more()}>Add 150 calories</button>
              )}
              <p>
                <strong>Small habit this week:</strong> {advice.habit}
              </p>
              <WhyCard advice={advice} />
            </article>
          )}
          {link && (
            <article className="coach-advice coach-noticed" aria-label="Something we noticed">
              <h4>Something we noticed</h4>
              <p>{link.text}</p>
              <p>{link.tip}</p>
              <p className="muted">{link.basis}</p>
              <WhyCard evidence="sleep" />
            </article>
          )}
          {linked && (
            <>
              <p className="muted">Sent to your coach for this week.</p>
              <CheckInView c={now} replyLabel="Your coach:" />
            </>
          )}
          {!now.reply && (
            <button className="link" onClick={() => setEditing(true)}>
              Change answers
            </button>
          )}
        </>
      )}
      {earlier.length > 0 && (
        <details>
          <summary>Earlier weeks</summary>
          {earlier.map((c) => (
            <article key={c.id} aria-label={weekLabel(c.weekStart)}>
              <h4>{weekLabel(c.weekStart)}</h4>
              <CheckInView c={c} replyLabel="Your coach:" />
            </article>
          ))}
        </details>
      )}
    </section>
  )
}
