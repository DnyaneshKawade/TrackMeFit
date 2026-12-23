// A search box with a mic inside it, like WhatsApp (spec T-240). Used for
// foods and exercises. The phone's own voice typing fills the box. When this
// phone or app can't do voice typing, the mic points to the keyboard's mic.

import { useMemo, useRef, useState } from 'react'
import { markVoiceNoteSeen, phoneListen, voiceNoteSeen, type Listen, type ListenError } from '../log/voice'

const MESSAGES: Record<ListenError, string> = {
  denied: 'Allow the microphone for this app in your phone settings.',
  noSpeech: 'We didn’t hear anything. Tap the mic and speak.',
  unavailable: 'Voice search doesn’t work here. Tap the mic on your keyboard instead.',
  other: 'Couldn’t hear that. Try again, or type it.',
}

export function SearchField({
  value,
  onChange,
  label,
  placeholder,
  example,
  listen,
  autoFocus,
}: {
  value: string
  onChange: (text: string) => void
  /** The box's name for screen readers, like "Search foods". */
  label: string
  placeholder: string
  /** What to try saying, shown in the first-time note. */
  example: string
  /** For tests; left out, the phone's own voice typing is used. */
  listen?: Listen | null
  autoFocus?: boolean
}) {
  const voice = useMemo(() => (listen === undefined ? phoneListen() : listen), [listen])
  const input = useRef<HTMLInputElement>(null)
  const [asking, setAsking] = useState(false)
  const [on, setOn] = useState<{ stop: () => void } | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const keyboard = () => {
    input.current?.focus()
    setMessage(MESSAGES.unavailable)
  }
  const start = () => {
    setAsking(false)
    setMessage(null)
    markVoiceNoteSeen()
    if (!voice) return keyboard()
    // Some phones end or fail at once, before listen() returns.
    let over = false
    const end = () => {
      over = true
      setOn(null)
    }
    const handle = voice({
      onText: onChange,
      onEnd: end,
      onError: (why) => {
        end()
        if (why === 'unavailable') keyboard()
        else setMessage(MESSAGES[why])
      },
    })
    if (!over) setOn(handle)
  }
  const tap = () => {
    if (on) return on.stop()
    if (!voice) return keyboard()
    if (voiceNoteSeen()) start()
    else setAsking(true)
  }

  return (
    <div className="search-field">
      <div className="search-box">
        <input
          ref={input}
          className="search"
          aria-label={label}
          placeholder={on ? 'Listening…' : placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoFocus={autoFocus}
        />
        <button type="button" className={on ? 'mic listening' : 'mic'} aria-label={on ? 'Stop listening' : 'Search by voice'} aria-pressed={!!on} onClick={tap}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0" />
            <path d="M12 18v3" />
          </svg>
        </button>
      </div>
      {on && <p className="muted" role="status">Listening… Tap the mic to stop.</p>}
      {asking && (
        <div className="note" role="dialog" aria-label="Before you speak">
          <p>Your phone turns your voice into words.</p>
          <p>On many phones, Google or Apple hears the sound to do this.</p>
          <p>We never get or keep the sound. We only see the words.</p>
          <p className="muted">Try: “{example}”.</p>
          <button className="primary" onClick={start}>Start speaking</button>{' '}
          <button className="link" onClick={() => setAsking(false)}>Cancel</button>
        </div>
      )}
      {message && <p className="error" role="alert">{message}</p>}
    </div>
  )
}
