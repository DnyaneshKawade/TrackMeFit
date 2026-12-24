// The Ask box (spec T-242). One question, one answer, from our own library.
// Nothing is saved to the person's account. A question we can't answer is
// passed to onMiss, with no name, so we know which card to write next.

import { useEffect, useMemo, useRef, useState } from 'react'
import { ask, buildIndex, type AskIndex, type AskResult } from '../engine/ask'
import { forYou, hello, type AskMe } from '../engine/askForYou'
import { SearchField } from '../ui/SearchField'
import type { Listen } from '../log/voice'
import { ASK_CARDS } from './cards'
import type { AskCard, Sure } from './types'
import './ask.css'

let built: AskIndex | null = null
/** The index is built once, the first time the box opens. */
const index = () => (built ??= buildIndex(ASK_CARDS))

const SURE: Record<Sure, string> = {
  strong: 'Many good studies agree.',
  good: 'Some good studies agree.',
  early: 'Only a few small studies so far.',
}

const STARTERS = ['How do I lose belly fat?', 'Kitna protein chahiye?', 'Can I eat rice on a diet?', 'Why is my weight not going down?']

export function AskBox({
  initial = '',
  onClose,
  onMiss,
  listen,
  me = {},
}: {
  initial?: string
  onClose: () => void
  /** Saves a question we had no answer for, with no name attached. */
  onMiss?: (question: string) => void
  listen?: Listen | null
  /** What the app knows about this person, to fit the answer. Stays on the phone. */
  me?: AskMe
}) {
  const [text, setText] = useState(initial)
  const [asked, setAsked] = useState(initial)
  const result: AskResult | null = useMemo(() => (asked.trim() ? ask(index(), asked) : null), [asked])

  // Each missed question is saved once, however often the screen draws.
  const saved = useRef(new Set<string>())
  useEffect(() => {
    const q = asked.trim().slice(0, 200)
    if (!result || result.card || result.offTopic || q.length <= 3 || saved.current.has(q)) return
    saved.current.add(q)
    onMiss?.(q)
  }, [result, asked, onMiss])

  const go = (q: string) => {
    setText(q)
    setAsked(q)
  }

  return (
    <main className="ask">
      <header className="ask-head">
        <button className="link back" onClick={onClose}>
          Back
        </button>
        <h1>Ask a question</h1>
        <p className="muted">Ask about food, workouts, sleep or your body. English or Hinglish is fine.</p>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setAsked(text)
        }}
      >
        <SearchField value={text} onChange={setText} label="Your question" placeholder="Type or speak your question" example="vajan kaise kam kare" listen={listen} autoFocus />
        <button type="submit" className="primary" disabled={!text.trim()}>
          Ask
        </button>
      </form>

      {!result && (
        <section className="ask-starters" aria-label="Try asking">
          <h2>Try asking</h2>
          {STARTERS.map((q) => (
            <button key={q} className="chip" onClick={() => go(q)}>
              {q}
            </button>
          ))}
        </section>
      )}

      {result?.card && <Answer card={result.card} me={me} />}

      {result && !result.card && (
        <section className="card ask-none" role="status">
          <p>{result.reason}</p>
          {!result.offTopic && onMiss && <p className="muted">We saved your question with no name. We will write an answer.</p>}
        </section>
      )}

      {result && result.also.length > 0 && (
        <section className="ask-also" aria-label="You can also ask">
          <h2>{result.card ? 'You can also ask' : 'Close to your question'}</h2>
          {result.also.map((c) => (
            <button key={c.id} className="chip" onClick={() => go(c.q)}>
              {c.q}
            </button>
          ))}
        </section>
      )}
    </main>
  )
}

function Answer({ card, me }: { card: AskCard; me: AskMe }) {
  const hi = hello(me)
  const mine = forYou(card, me)
  return (
    <article className="card ask-answer" aria-label={card.q}>
      {hi && <p className="ask-hi">{hi}</p>}
      <h2>{card.q}</h2>
      {card.doctor && <p className="ask-doctor">This is not medical advice. A doctor can check what is right for you.</p>}
      {card.answer.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {mine.length > 0 && (
        <div className="ask-mine" aria-label="For you">
          <strong>For you</strong>
          {mine.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
      )}
      {card.step && (
        <p className="ask-step">
          <strong>Try this today:</strong> {card.step}
        </p>
      )}
      <details>
        <summary>How sure is this?</summary>
        <p>{SURE[card.sure]}</p>
        <p className="muted">Studies: {card.sources.join(', ')}</p>
      </details>
    </article>
  )
}
