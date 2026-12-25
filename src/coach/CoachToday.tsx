import { useState } from 'react'
import type { ClientAttention } from '../engine/attention'
import { suggestedMessage } from '../engine/coachReplies'
import type { ClientRow } from './store'
import type { ChatStore } from './chat'

const firstName = (name: string) => name.split(' ')[0] || name

/** Coach Today (T-286): the clients who need a message now, each with a kind
 * message ready to send in one tap, or to change first on their page. */
export function CoachToday({
  clients,
  chat,
  onOpen,
  max = 5,
}: {
  clients: ClientAttention<ClientRow>[]
  chat: ChatStore
  onOpen?: (item: ClientAttention<ClientRow>) => void
  max?: number
}) {
  const [sent, setSent] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const need = clients.filter((c) => c.flags.length)
  // On-track clients get a well done once the needy ones are covered.
  const list = (need.length ? need : clients).slice(0, max)

  const send = async (linkId: string, text: string) => {
    setBusy(linkId)
    setError(null)
    try {
      await chat.send(linkId, text)
      setSent((s) => new Set(s).add(linkId))
    } catch {
      setError('Couldn’t send. Check your connection and try again.')
    }
    setBusy(null)
  }

  return (
    <section className="coach-today" aria-label="Today">
      <h3>Today</h3>
      <p className="muted">{need.length ? 'Send one message to each. It keeps them going.' : 'Everyone is on track. Say well done.'}</p>
      <ul className="today-todo">
        {list.map((item) => {
          const { client: c, flags } = item
          const first = firstName(c.name)
          const msg = suggestedMessage(flags, first)
          const done = sent.has(c.linkId)
          return (
            <li key={c.linkId} aria-label={`${c.name}: ${msg.why}`}>
              <div className="todo-head">
                <strong>{c.name}</strong>
                <span className="muted">{msg.why}</span>
              </div>
              <p className="todo-msg">“{msg.text}”</p>
              <div className="actions">
                {done ? (
                  <span className="sent" role="status">Sent ✓</span>
                ) : (
                  <button className="primary small" disabled={busy === c.linkId} aria-label={`Send to ${first}`} onClick={() => void send(c.linkId, msg.text)}>
                    Send
                  </button>
                )}
                {onOpen && (
                  <button className="link" aria-label={`Change message for ${first}`} onClick={() => onOpen(item)}>
                    Change first
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
