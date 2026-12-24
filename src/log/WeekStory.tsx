// "Your week" as a story (spec T-272): one idea per slide, swiped like a
// phone story, so the week's wins feel like wins. The last slide is the one
// next step. Built on the T-149 card; nothing new is read or saved.

import { useRef, useState } from 'react'
import type { PeriodCard } from '../engine/weekCard'

export function WeekStory({ card, onDone }: { card: PeriodCard; onDone: () => void }) {
  const slides: { key: string; big?: string; text: string }[] = [
    ...card.wins.map((w, i) => ({ key: `win-${i}`, text: w })),
    ...(card.before && card.after ? [{ key: 'weight', big: `${card.before} → ${card.after}`, text: 'Your average weight, before and now.' }] : []),
    { key: 'next', text: card.next },
  ]
  const [at, setAt] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const go = (i: number) => {
    setAt(i)
    const el = track.current?.children[i] as HTMLElement | undefined
    el?.scrollIntoView?.({ behavior: 'smooth', inline: 'start', block: 'nearest' })
  }
  const onScroll = () => {
    const t = track.current
    if (t && t.clientWidth) setAt(Math.round(t.scrollLeft / t.clientWidth))
  }
  const last = at >= slides.length - 1
  return (
    <section className="info period story" aria-label={card.title}>
      <h3>{card.title}</h3>
      <div className="story-track" ref={track} onScroll={onScroll}>
        {slides.map((s, i) => (
          <div key={s.key} className={`story-slide${s.key === 'next' ? ' story-next' : ''}`} aria-hidden={i !== at} role="group" aria-label={`${i + 1} of ${slides.length}`}>
            {s.key === 'next' && <span className="story-kicker">Next week</span>}
            {s.big && <strong className="story-big">{s.big}</strong>}
            <p>{s.text}</p>
          </div>
        ))}
      </div>
      <div className="story-foot">
        <span className="story-dots" aria-hidden="true">
          {slides.map((s, i) => (
            <i key={s.key} className={i === at ? 'on' : ''} />
          ))}
        </span>
        {last ? (
          <button className="primary" onClick={onDone}>
            Done
          </button>
        ) : (
          <button className="link" onClick={() => go(at + 1)}>
            Next
          </button>
        )}
      </div>
    </section>
  )
}
