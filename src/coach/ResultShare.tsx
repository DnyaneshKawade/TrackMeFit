import { useEffect, useState } from 'react'
import type { WeighIn } from '../engine/diet'
import { resultText } from '../engine/resultCard'
import type { CoachStore, ResultShare } from './store'

/** Coach side (T-292): ask the client to share a result, then share it once they say yes. */
export function ShareResult({ store, linkId, first, weighIns, workouts = 0 }: { store: CoachStore; linkId: string; first: string; weighIns: WeighIn[] | null; workouts?: number }) {
  const [list, setList] = useState<ResultShare[] | null>(null)
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => {
    store.resultShares?.(linkId).then(setList, () => setList([]))
  }, [store, linkId])

  if (!store.resultShares || !store.askResultShare || !list || !weighIns) return null
  const result = resultText(weighIns, workouts)
  const latest = list[0]
  if (!result && !latest) return null

  const ask = async () => {
    if (!result) return
    try {
      const s = await store.askResultShare!(linkId, result.text)
      setList([s, ...list])
    } catch {
      setNote('Couldn’t send. Check your connection.')
    }
  }
  const share = async (text: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ text })
      } catch {
        // The person closed the share sheet.
      }
    } else {
      await navigator.clipboard?.writeText(text)
      setNote('Copied. Paste it where you like.')
    }
  }

  return (
    <section className="share-result" aria-label="Share a result">
      <h3>Share a result</h3>
      {latest?.status === 'yes' ? (
        <>
          <p className="result-card">“{latest.body}”</p>
          <button className="primary" onClick={() => void share(latest.body)}>Share</button>
        </>
      ) : latest?.status === 'asked' ? (
        <p className="muted">Waiting for {first} to say yes to: “{latest.body}”</p>
      ) : result ? (
        <>
          <p className="result-card">“{result.text}”</p>
          <p className="muted">{result.reason} {first} must say yes first.</p>
          {latest?.status === 'no' && <p className="muted">{first} said no last time.</p>}
          <button className="primary small" onClick={() => void ask()}>Ask {first}</button>
        </>
      ) : null}
      {note && <p className="muted" role="status">{note}</p>}
    </section>
  )
}

/** Client side: the coach asks to share these exact words. Yes or no. */
export function ShareAsk({ store, linkId, coachFirst }: { store: CoachStore; linkId: string; coachFirst: string }) {
  const [ask, setAsk] = useState<ResultShare | null>(null)
  const [done, setDone] = useState<string | null>(null)

  useEffect(() => {
    store.resultShares?.(linkId).then((l) => setAsk(l.find((s) => s.status === 'asked') ?? null), () => setAsk(null))
  }, [store, linkId])

  if (done) return <p className="muted" role="status">{done}</p>
  if (!store.answerResultShare || !ask) return null

  const answer = async (yes: boolean) => {
    try {
      await store.answerResultShare!(ask.id, yes)
      setDone(yes ? `Thanks. ${coachFirst} can share it now.` : `Okay. ${coachFirst} won’t share it.`)
    } catch {
      setDone('Couldn’t save. Check your connection.')
    }
  }

  return (
    <section className="share-ask" aria-label="Share your result">
      <h3>{coachFirst} asks to share your result</h3>
      <p className="result-card">“{ask.body}”</p>
      <p className="muted">No name or photo. It is fine to say no.</p>
      <div className="actions">
        <button className="primary small" onClick={() => void answer(true)}>Yes, share it</button>
        <button className="link" onClick={() => void answer(false)}>No</button>
      </div>
    </section>
  )
}
