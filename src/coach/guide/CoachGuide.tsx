// The coach guide screen (spec T-296): search research cards by any word,
// or pick a topic. Each card opens to what to do and what studies found.

import { useMemo, useState } from 'react'
import { SURE_WORD } from '../../engine/evidence'
import { searchGuide, TOPICS, type GuideTopic } from './cards'

export function CoachGuide({ onBack }: { onBack: () => void }) {
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState<GuideTopic | null>(null)
  const cards = useMemo(() => searchGuide(query, topic), [query, topic])

  return (
    <main className="log progress clients coach-guide">
      <button className="link back" onClick={onBack}>All clients</button>
      <h2>Coach guide</h2>
      <p className="muted">What the research says, and what to do with each client.</p>
      <input type="search" aria-label="Search the guide" placeholder="Search, like plateau or PCOS" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="chips" role="group" aria-label="Topics">
        <button aria-pressed={topic === null} onClick={() => setTopic(null)}>All</button>
        {TOPICS.map((t) => (
          <button key={t} aria-pressed={topic === t} onClick={() => setTopic(topic === t ? null : t)}>
            {t}
          </button>
        ))}
      </div>
      {cards.length === 0 && <p className="muted">Nothing found. Try another word.</p>}
      <ul className="guide-cards" aria-label="Guide cards">
        {cards.map((c) => (
          <li key={c.id}>
            <details>
              <summary>
                {c.title} <span className="muted">· {c.topic}</span>
              </summary>
              <h4>What to do</h4>
              <ul>
                {c.doThis.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
              <h4>What studies found</h4>
              <ul>
                {c.says.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
              <p className="muted">
                {SURE_WORD[c.sure]} Studies: {c.studies.join(', ')}.
              </p>
            </details>
          </li>
        ))}
      </ul>
    </main>
  )
}
