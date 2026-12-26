import { useState } from 'react'
import type { ClientAttention } from '../engine/attention'
import { dropRisk, type Activity } from '../engine/dropRisk'
import type { ChatStore } from './chat'
import type { ClientRow } from './store'
import { WhyCard } from './WhyCard'

/** The drop-off radar (T-294): clients who log less than their own usual,
 * have gone quiet, or had a slow start. Each comes with a kind message the
 * coach sends in one tap. Shows nothing when nobody is drifting. */
export function DropRadar({
  clients,
  activity,
  today,
  chat,
  onOpen,
  max = 5,
}: {
  clients: ClientAttention<ClientRow>[]
  activity: Map<string, Activity>
  today: string
  chat?: ChatStore
  onOpen?: (item: ClientAttention<ClientRow>) => void
  max?: number
}) {
  const [sent, setSent] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const flagged = clients
    .flatMap((item) => {
      const a = activity.get(item.client.clientId)
      const risk = a ? dropRisk(item.client, a, today) : null
      return risk ? [{ item, risk }] : []
    })
    .sort((x, y) => y.risk.score - x.risk.score)
  if (!flagged.length) return null

  const send = async (linkId: string, text: string) => {
    if (!chat) return
    setError(null)
    try {
      await chat.send(linkId, text)
      setSent((s) => new Set(s).add(linkId))
    } catch {
      setError('Couldn’t send. Check your connection and try again.')
    }
  }

  return (
    <section className="drop-radar" aria-label="Might stop soon">
      <h3>Might stop soon</h3>
      <p className="muted">People go quiet before they quit. A kind message now helps most.</p>
      <ul className="today-todo">
        {flagged.slice(0, max).map(({ item, risk }) => {
          const c = item.client
          const first = c.name.split(' ')[0] || c.name
          return (
            <li key={c.linkId} aria-label={c.name}>
              <div className="todo-head">
                <strong>{c.name}</strong>
                <span className={`risk-${risk.level}`}>{risk.level === 'at-risk' ? 'At risk' : 'Drifting'}</span>
              </div>
              <ul className="risk-reasons">
                {risk.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <p className="todo-msg">“{risk.message}”</p>
              <div className="actions">
                {sent.has(c.linkId) ? (
                  <span className="sent" role="status">Sent ✓</span>
                ) : (
                  chat && (
                    <button className="primary small" aria-label={`Send to ${first}`} onClick={() => void send(c.linkId, risk.message)}>
                      Send
                    </button>
                  )
                )}
                {onOpen && (
                  <button className="link" aria-label={`Open ${first}`} onClick={() => onOpen(item)}>
                    Open
                  </button>
                )}
              </div>
              <WhyCard evidence={risk.evidence} />
            </li>
          )
        })}
      </ul>
      {flagged.length > max && <p className="muted">And {flagged.length - max} more in your list.</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
