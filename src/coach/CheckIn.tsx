import { useEffect, useState } from 'react'
import type { ClientSummary } from '../engine/attention'
import { draftCheckIn, type CheckInDraft } from '../engine/checkInDraft'
import type { TargetValues } from '../targets/types'
import { WhyCard } from './WhyCard'
import type { WeighIn } from '../progress/types'
import { checkAnswers, describeWeekWeight, MAX_NOTE, MAX_REPLY, QUESTIONS, scoreLine, weekLabel, weekWeight, type Answers, type CheckIn, type CheckInStore, type Score } from './checkIns'
import { Skeleton } from '../ui/Skeleton'

/** Six 1-to-5 scores and notes; used by the person (T-026e, T-230). The
 * question for the coach shows only for a person with a coach. */
export function CheckInForm({ initial, onSave, onCancel, forCoach = true }: { initial: Partial<Answers>; onSave: (a: Answers) => Promise<void>; onCancel?: () => void; forCoach?: boolean }) {
  const [a, setA] = useState<Partial<Answers>>({ note: '', ask: '', ...initial })
  const [problems, setProblems] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  const save = async () => {
    const found = checkAnswers(a)
    setProblems(found)
    if (found.length) return
    setBusy(true)
    try {
      await onSave(a as Answers)
    } catch {
      setProblems(['Couldn’t send your check-in. Check your connection and try again.'])
      setBusy(false)
    }
  }

  return (
    <div className="check-in-form">
      <p className="muted">1 is poor, 5 is great. For feeling full, 1 means hungry a lot.</p>
      {QUESTIONS.map((q) => (
        <div key={q.key} className="range" role="group" aria-label={q.label}>
          <span className="check-in-q">{q.label}</span>
          {([1, 2, 3, 4, 5] as Score[]).map((n) => (
            <button key={n} type="button" className={`chip${a[q.key] === n ? ' on' : ''}`} aria-pressed={a[q.key] === n} onClick={() => setA({ ...a, [q.key]: n })}>
              {n}
            </button>
          ))}
        </div>
      ))}
      <label className="field">
        <span>How did the week go?</span>
        <textarea value={a.note} maxLength={MAX_NOTE} onChange={(e) => setA({ ...a, note: e.target.value })} />
      </label>
      {forCoach && (
        <label className="field">
          <span>Anything you need from your coach?</span>
          <textarea value={a.ask} maxLength={MAX_NOTE} onChange={(e) => setA({ ...a, ask: e.target.value })} />
        </label>
      )}
      {problems.length > 0 && (
        <ul className="error" role="alert">
          {problems.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}
      <button className="primary" disabled={busy} onClick={() => void save()}>{forCoach ? 'Send check-in' : 'Save my week'}</button>
      {onCancel && <button className="link" onClick={onCancel}>Cancel</button>}
    </div>
  )
}

/** One check-in with its notes and the coach's reply. */
export function CheckInView({ c, replyLabel }: { c: CheckIn; replyLabel: string }) {
  return (
    <>
      <p>{scoreLine(c)}</p>
      {c.note && <p>“{c.note}”</p>}
      {c.ask && <p><strong>Asked:</strong> {c.ask}</p>}
      {c.reply && (
        <p className="check-in-reply">
          <strong>{replyLabel}</strong> {c.reply}
        </p>
      )}
    </>
  )
}

/** A client's check-ins for their coach, with the week's weight and a reply box (T-026e). */
/** What the coach's reply draft needs (T-293). */
export interface DraftFor {
  client: ClientSummary
  target: TargetValues | null
  latestKg: number | null
  /** Saves the suggested target change, after the coach sends the reply. */
  onApply: (values: TargetValues) => Promise<void>
  /** Opens the next client with a check-in waiting, once this one is sent. */
  next?: { name: string; go: () => void }
}

export function ClientCheckIns({ store, weighIns, first, draftFor }: { store: CheckInStore; weighIns: WeighIn[] | null; first: string; draftFor?: DraftFor }) {
  const [list, setList] = useState<CheckIn[] | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [plan, setPlan] = useState<{ id: string; draft: CheckInDraft } | null>(null)
  const [apply, setApply] = useState(true)
  const [done, setDone] = useState<string | null>(null)

  useEffect(() => {
    store.list(8).then(setList, () => {
      setList([])
      setError('Couldn’t load check-ins. Check your connection.')
    })
  }, [store])

  // The newest check-in without a reply gets a drafted reply, once (T-293).
  useEffect(() => {
    if (!list || !draftFor || plan) return
    const open = list.findIndex((c) => !c.reply)
    if (open !== 0) return
    const draft = draftCheckIn({ client: draftFor.client, checks: list, target: draftFor.target, latestKg: draftFor.latestKg })
    if (!draft) return
    setPlan({ id: list[0].id, draft })
    setDrafts((d) => ({ ...d, [list[0].id]: d[list[0].id] || draft.text }))
  }, [list, draftFor, plan])

  const send = async (c: CheckIn) => {
    const text = (drafts[c.id] ?? '').trim()
    if (!text) return setError('Write a reply first.')
    setError(null)
    try {
      const saved = await store.reply(c.id, text)
      setList((l) => l?.map((x) => (x.id === c.id ? saved : x)) ?? null)
    } catch {
      return setError('Couldn’t send the reply. Check your connection.')
    }
    const step = plan?.id === c.id && apply ? plan.draft.step : null
    if (step && draftFor) {
      try {
        await draftFor.onApply(step.values)
        setDone(`Reply sent. New targets saved: ${step.line}.`)
      } catch {
        setError('Reply sent, but the new targets weren’t saved. Change them below.')
      }
    } else setDone('Reply sent.')
  }

  return (
    <section aria-label="Check-ins">
      <h3>Weekly check-ins</h3>
      {error && <p className="error" role="alert">{error}</p>}
      {list === null ? (
        <Skeleton cards={1} lines={1} />
      ) : !list.length ? (
        <p className="muted">No check-ins yet. {first} sends one from the Progress tab each week.</p>
      ) : (
        list.map((c) => (
          <article key={c.id} aria-label={weekLabel(c.weekStart)} className="check-in">
            <h4>{weekLabel(c.weekStart)}</h4>
            {weighIns && <p className="muted">{describeWeekWeight(weekWeight(weighIns, c.weekStart))}</p>}
            <CheckInView c={c} replyLabel="You replied:" />
            {!c.reply && (
              <div className="check-in-answer">
                {plan?.id === c.id && (
                  <div className="draft-note" role="note" aria-label="Drafted reply">
                    <p className="muted">Drafted from {first}’s week. Change anything before you send.</p>
                    {plan.draft.step ? (
                      <div className="draft-step">
                        <strong>Suggested change: {plan.draft.step.line}</strong>
                        <p className="muted">{plan.draft.step.why}</p>
                        <label className="check">
                          <input type="checkbox" checked={apply} onChange={(e) => setApply(e.target.checked)} />
                          Save this change when I send
                        </label>
                      </div>
                    ) : (
                      <p className="muted">No target change this week. {plan.draft.why}</p>
                    )}
                    <WhyCard evidence={plan.draft.evidence} />
                  </div>
                )}
                <label className="field">
                  <span>Reply to {first}</span>
                  <textarea value={drafts[c.id] ?? ''} maxLength={MAX_REPLY} onChange={(e) => setDrafts({ ...drafts, [c.id]: e.target.value })} />
                </label>
                <button className="primary" onClick={() => void send(c)}>Send reply</button>
              </div>
            )}
          </article>
        ))
      )}
      {done && (
        <p role="status" className="sent">
          {done}{' '}
          {draftFor?.next && (
            <button className="link" onClick={draftFor.next.go}>
              Next check-in: {draftFor.next.name}
            </button>
          )}
        </p>
      )}
    </section>
  )
}
