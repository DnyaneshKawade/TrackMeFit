// The "Did you know?" card on Today (spec T-265): one fact a week from the
// Ask cards. A small file of tip cards loads only when Today shows (T-244).

import { useEffect, useState } from 'react'
import { weeklyTip, type Tip } from '../engine/weeklyTip'
import { openAsk } from './openAsk'
import { askSource } from './askSource'

const SEEN_KEY = 'tmf-tips-seen'
const DONE_KEY = 'tmf-tip-done'

function read(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
function write(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list.slice(-200)))
  } catch {
    // Not kept: the tip may show again.
  }
}

export function WeeklyTip({ monday, goal, seed }: { monday: string; goal: string | null; seed?: string }) {
  const [tip, setTip] = useState<Tip | null>(null)
  const [closed, setClosed] = useState(() => read(DONE_KEY).includes(monday))
  useEffect(() => {
    if (closed) return
    let live = true
    askSource().tips().then((ASK_CARDS) => {
      if (!live) return
      // Kept as "monday:card id", so this week's tip stays the same all week.
      const log = read(SEEN_KEY)
      const mine = log.find((e) => e.startsWith(monday + ':'))?.slice(monday.length + 1)
      const card = mine ? ASK_CARDS.find((c) => c.id === mine) : undefined
      const t = card ? { id: card.id, q: card.q, fact: card.answer[0] } : weeklyTip(ASK_CARDS, monday, new Set(log.map((e) => e.slice(e.indexOf(':') + 1))), goal, seed)
      if (t && !card) write(SEEN_KEY, [...log, `${monday}:${t.id}`])
      setTip(t)
    }, () => undefined)
    return () => {
      live = false
    }
  }, [monday, goal, seed, closed])
  if (closed || !tip) return null
  const close = () => {
    write(DONE_KEY, [...read(DONE_KEY), monday])
    setClosed(true)
  }
  return (
    <section className="info tip-card" aria-label="Did you know?">
      <p className="tip-q">
        <strong>Did you know?</strong> {tip.q}
      </p>
      <p>{tip.fact}</p>
      <button className="link" onClick={() => openAsk(tip.q)}>
        Read more
      </button>{' '}
      <button className="link" onClick={close}>
        Got it
      </button>
    </section>
  )
}
