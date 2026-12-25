// The Ask box (spec T-242). One question, one answer, from our own library.
// Nothing is saved to the person's account. A question we can't answer is
// passed to onMiss, with no name, so we know which card to write next.

import { useFullScreen } from '../ui/fullScreen'
import { useEffect, useMemo, useRef, useState } from 'react'
import { questionLanguage, type AskResult } from '../engine/ask'
import { forYou, hello, type AskMe } from '../engine/askForYou'
import { SearchField } from '../ui/SearchField'
import type { Listen } from '../log/voice'
import { askSource } from './askSource'
import type { AskCard, Sure } from './types'
import './ask.css'

/** The box starts loading the index while the phone is idle, so pressing
 * Ask only has to search (T-243, T-244). */
const whenIdle = (fn: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void) => number }
  if (w.requestIdleCallback) w.requestIdleCallback(fn)
  else setTimeout(fn, 50)
}

/** Shown when the answer files can't load, such as on a first use offline. */
export const OFFLINE = 'Ask needs the internet the first time. Please try again when you are online.'

const LANG_KEY = 'tmf-ask-lang'

/** The answer's language: the question's own, or for a short question like
 * "protein?" the language the person used last (T-244). */
function pickLanguage(q: string): 'hi' | 'en' {
  const lang = questionLanguage(q)
  try {
    if (lang) localStorage.setItem(LANG_KEY, lang)
    return lang ?? (localStorage.getItem(LANG_KEY) === 'hi' ? 'hi' : 'en')
  } catch {
    return lang ?? 'en'
  }
}

/** Screen words in each language. The question's language picks one (T-247). */
const WORDS = {
  en: {
    sure: { strong: 'Many good studies agree.', good: 'Some good studies agree.', early: 'Only a few small studies so far.' } as Record<Sure, string>,
    doctor: 'This is not medical advice. A doctor can check what is right for you.',
    forYou: 'For you',
    step: 'Try this today:',
    howSure: 'How sure is this?',
    studies: 'Studies',
    also: 'You can also ask',
    close: 'Close to your question',
  },
  hi: {
    sure: { strong: 'Kayi achhi studies yahi kehti hain.', good: 'Kuch achhi studies yahi kehti hain.', early: 'Abhi bas kuch chhoti studies hain.' } as Record<Sure, string>,
    doctor: 'Ye doctor ki salah nahi hai. Aapke liye kya sahi hai, doctor bata sakte hain.',
    forYou: 'Aapke liye',
    step: 'Aaj ye try karo:',
    howSure: 'Ye kitna pakka hai?',
    studies: 'Studies',
    also: 'Ye bhi pooch sakte ho',
    close: 'Aapke sawaal ke paas',
  },
}
type Words = (typeof WORDS)['en']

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
  // Each answer is kept with its question, so an old answer never shows
  // for a new question while the new one loads.
  const [found, setFound] = useState<{ q: string; r: AskResult } | null>(null)
  useEffect(() => {
    if (!asked.trim()) return
    let live = true
    askSource()
      .ask(asked)
      .then(
        (r) => live && setFound({ q: asked, r }),
        () => live && setFound({ q: asked, r: { card: null, also: [], reason: OFFLINE, score: 0, offTopic: true } }),
      )
    return () => {
      live = false
    }
  }, [asked])
  const result = asked.trim() && found?.q === asked ? found.r : null
  const hin = useMemo(() => pickLanguage(asked) === 'hi', [asked])
  useEffect(() => whenIdle(() => askSource().warm()), [])
  const w: Words = hin ? WORDS.hi : WORDS.en

  // Each missed question is saved once, however often the screen draws.
  const saved = useRef(new Set<string>())
  useEffect(() => {
    const q = asked.trim().slice(0, 200)
    if (!result || result.card || result.offTopic || q.length <= 3 || saved.current.has(q)) return
    saved.current.add(q)
    onMiss?.(q)
  }, [result, asked, onMiss])

  useFullScreen()
  const go = (q: string) => {
    setText(q)
    setAsked(q)
  }

  return (
    <main className="ask" lang={hin ? 'hi-Latn' : 'en'}>
      {/* Full screen with Close on the right, like template page 20. */}
      <header className="ask-head sheet-head">
        <h1 aria-label="Ask a question">Ask</h1>
        <button className="link" onClick={onClose}>
          Close
        </button>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setAsked(text)
        }}
      >
        <SearchField value={text} onChange={setText} label="Your question" placeholder="Ask in English or Hinglish" example="vajan kaise kam kare" listen={listen} autoFocus />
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

      {result?.card && <Answer card={result.card} me={me} hin={hin} />}

      {result && !result.card && (
        <section className="card ask-none" role="status">
          <p>{result.reason}</p>
          {!result.offTopic && onMiss && <p className="muted">We saved your question with no name. We will write an answer.</p>}
        </section>
      )}

      {result && result.also.length > 0 && (
        <section className="ask-also" aria-label="You can also ask">
          <h2>{result.card ? w.also : w.close}</h2>
          {result.also.map((c) => (
            <button key={c.id} className="chip" onClick={() => go(hin && c.hi ? c.hi.q : c.q)}>
              {hin && c.hi ? c.hi.q : c.q}
            </button>
          ))}
        </section>
      )}
    </main>
  )
}

function Answer({ card, me, hin }: { card: AskCard; me: AskMe; hin: boolean }) {
  const w: Words = hin ? WORDS.hi : WORDS.en
  const h = hin ? card.hi : undefined
  const greet = hello(me, !!h)
  const mine = forYou(card, me, !!h)
  const q = h?.q ?? card.q
  const answer = h?.answer ?? card.answer
  const step = h ? h.step : card.step
  return (
    <article className="card ask-answer" aria-label={q}>
      {greet && <p className="ask-hi">{greet}</p>}
      <h2>{q}</h2>
      {card.doctor && <p className="ask-doctor">{w.doctor}</p>}
      {answer.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {mine.length > 0 && (
        <div className="ask-mine" aria-label={w.forYou}>
          <strong>{w.forYou}</strong>
          {mine.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
      )}
      {step && (
        <p className="ask-step">
          <strong>{w.step}</strong> {step}
        </p>
      )}
      <details>
        <summary>{w.howSure}</summary>
        <p>{w.sure[card.sure]}</p>
        <p className="muted">
          {w.studies}: {card.sources.join(', ')}
        </p>
      </details>
    </article>
  )
}
