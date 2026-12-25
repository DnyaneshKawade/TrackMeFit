// The Account page (spec T-042a5): download my data, ask for a change, and
// delete my account.

import { useSubPage } from '../ui/fullScreen'
import { Credits } from './Credits'
import { ConfirmDelete } from '../ui/ConfirmDelete'
import { useEffect, useState, type ReactNode } from 'react'
import { MenuRow } from '../ui/MenuRow'
import { ICONS } from '../ui/icons'
import { dataError, type DataRequest, type DataStore, type FeedbackKind } from './data'
import { MyReport } from './MyReport'
import type { CoachStore } from '../coach/store'
import { Security, type SecurityProps } from './Security'
import { FamilyPart } from '../family/FamilyPart'
import type { FamilyStore } from '../family/family'
import type { WeightUnit } from '../engine/units'
import { applyTheme, readTheme, saveTheme, type ThemeChoice } from '../settings/theme'
import { applyMotion, readMotion, saveMotion, type MotionChoice } from '../settings/motion'
import { readWeekCount, saveWeekCount, type WeekCountChoice } from '../settings/weekCount'
import { PhoneAlerts } from './PhoneAlerts'
import type { AlertStore, PushResult } from '../settings/alerts'
import './account.css'
import { Skeleton } from '../ui/Skeleton'
import { JoinGym } from '../gym/Gym'
import type { GymStore } from '../gym/store'

export interface UnitsProps {
  unit: WeightUnit
  onChange: (unit: WeightUnit) => Promise<void>
}

const LOOKS: [ThemeChoice, string][] = [
  ['system', 'Phone setting'],
  ['light', 'Light'],
  ['dark', 'Dark'],
]

/** Light or dark (T-101b). Saved on this phone only. */
function Look() {
  const [choice, setChoice] = useState<ThemeChoice>(() => readTheme())
  const pick = (c: ThemeChoice) => {
    setChoice(c)
    saveTheme(c)
    applyTheme(c)
  }
  return (
    <section aria-label="Look">
      <h3>Look</h3>
      <span className="range" role="group" aria-label="Light or dark">
        {LOOKS.map(([c, label]) => (
          <button key={c} className="chip" aria-pressed={c === choice} onClick={() => pick(c)}>
            {label}
          </button>
        ))}
      </span>
      <p className="muted">This is saved on this phone only.</p>
    </section>
  )
}

/** Small moves and a buzz for wins, or none (T-157). Saved on this phone only. */
function Motion() {
  const [choice, setChoice] = useState<MotionChoice>(() => readMotion())
  const pick = (c: MotionChoice) => {
    setChoice(c)
    saveMotion(c)
    applyMotion(c)
  }
  return (
    <section aria-label="Motion">
      {/* A switch, like template page 18. */}
      <label className="switch-row">
        <span>
          <h3>Motion</h3>
          <span className="muted switch-what">Small moves and a buzz when you win. Off if your phone reduces motion.</span>
        </span>
        <input type="checkbox" role="switch" className="switch" aria-label="Moves and buzz for wins" checked={choice === 'on'} onChange={() => pick(choice === 'on' ? 'off' : 'on')} />
      </label>
    </section>
  )
}

/** Show or hide the week count on the Food tab (T-141). Saved on this phone only. */
function WeekCount() {
  const [choice, setChoice] = useState<WeekCountChoice>(() => readWeekCount())
  const pick = (c: WeekCountChoice) => {
    setChoice(c)
    saveWeekCount(c)
  }
  return (
    <section aria-label="Week count">
      <label className="switch-row">
        <span>
          <h3>Week count</h3>
          <span className="muted switch-what">Days you logged this week, on the Food tab.</span>
        </span>
        <input type="checkbox" role="switch" className="switch" aria-label="Days this week on the Food tab" checked={choice === 'show'} onChange={() => pick(choice === 'show' ? 'hide' : 'show')} />
      </label>
    </section>
  )
}

/** kg or lb for gym weights (T-101). Saved with the account, so every phone matches. */
function Units({ unit, onChange }: UnitsProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pick = async (u: WeightUnit) => {
    if (u === unit) return
    setBusy(true)
    setError('')
    try {
      await onChange(u)
    } catch {
      setError('Couldn’t save this. Check your connection.')
    }
    setBusy(false)
  }
  return (
    <section aria-label="Units">
      <h3>Units</h3>
      <p>Gym weights in:</p>
      <span className="range" role="group" aria-label="Gym weights in">
        {(['kg', 'lb'] as const).map((u) => (
          <button key={u} className="chip" aria-pressed={u === unit} disabled={busy} onClick={() => void pick(u)}>
            {u}
          </button>
        ))}
      </span>
      <p className="muted">Your body weight stays in kg. Old sets show in the new unit too.</p>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

const FEEDBACK_KINDS: [FeedbackKind, string][] = [
  ['problem', 'Something is wrong'],
  ['idea', 'An idea'],
  ['other', 'Something else'],
]

/** A short note to the team, for the real-user test (T-140a). */
function SendFeedback({ store }: { store: DataStore }) {
  const [kind, setKind] = useState<FeedbackKind>('problem')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  return (
    <section aria-label="Send feedback">
      <h3>Send feedback</h3>
      <p>Tell us what works and what doesn't. We read every message.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setError('')
          setSent(false)
          setBusy(true)
          try {
            await store.sendFeedback(kind, note)
            setNote('')
            setSent(true)
          } catch (err) {
            setError(dataError(err))
          } finally {
            setBusy(false)
          }
        }}
      >
        <div className="range" role="group" aria-label="What is it about?">
          {FEEDBACK_KINDS.map(([k, label]) => (
            <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {label}
            </button>
          ))}
        </div>
        <label>
          Your message
          <textarea value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {sent && <p role="status">Thank you. Your message is sent.</p>}
        <button className="primary" disabled={busy || !note.trim()}>Send feedback</button>
      </form>
    </section>
  )
}

function AskForChange({ store }: { store: DataStore }) {
  const [list, setList] = useState<DataRequest[] | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const load = () => store.requests().then(setList, (e) => setError(dataError(e)))
  useEffect(() => {
    void load()
  }, [store]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-label="Ask for a change">
      <h4>Ask for a change</h4>
      <p>You can fix most things yourself in the app.</p>
      <p>If something is wrong that you can't fix, tell us here.</p>
      <p className="muted">We answer within 90 days.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setError('')
          setSent(false)
          try {
            await store.ask(note)
            setNote('')
            setSent(true)
            await load()
          } catch (err) {
            setError(dataError(err))
          }
        }}
      >
        <label>
          What is wrong?
          <textarea value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {sent && <p role="status">Sent. You will see our answer here.</p>}
        <button className="primary" disabled={!note.trim()}>Send</button>
      </form>
      <p>Want a summary of everything we keep about you? We send it within 90 days.</p>
      <button
        className="secondary"
        disabled={!!list?.some((r) => r.kind === 'summary' && r.status === 'open')}
        onClick={async () => {
          setError('')
          setSent(false)
          try {
            await store.askSummary()
            setSent(true)
            await load()
          } catch (err) {
            setError(dataError(err))
          }
        }}
      >
        Send me a summary of my data
      </button>
      {list && list.length > 0 && (
        <ul className="requests" aria-label="My requests">
          {list.map((r) => (
            <li key={r.id}>
              <p>{r.note}</p>
              <p className="muted">
                Sent on {day(r.createdAt)}. {r.status === 'open' ? 'Waiting for an answer.' : `Answered on ${day(r.closedAt ?? r.createdAt)}.`}
              </p>
              {r.answer && <p>Our answer: {r.answer}</p>}
              {r.status === 'open' && (
                <ConfirmDelete
                  label="Withdraw"
                  question="Withdraw this request?"
                  yes="Yes, withdraw"
                  onConfirm={async () => {
                    await store.withdraw(r.id)
                    await load()
                  }}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** "I want to coach" (T-103): asks the owner to make this account a coach,
 * so nobody signs up twice. The answer shows here. */
function CoachAsk({ store }: { store: DataStore }) {
  const [asked, setAsked] = useState<DataRequest | null | undefined>(undefined)
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const load = () =>
    store.requests().then(
      (list) => setAsked(list.find((r) => r.kind === 'coach') ?? null),
      () => setAsked(null),
    )
  useEffect(() => {
    void load()
  }, [store]) // eslint-disable-line react-hooks/exhaustive-deps
  if (asked === undefined) return null
  return (
    <section aria-label="Coach other people">
      <h3>Coach other people</h3>
      {asked?.status === 'open' ? (
        <>
          <p>We have your request from {day(asked.createdAt)}. We will answer here.</p>
          <ConfirmDelete
            label="Withdraw my request"
            question="Withdraw your request to coach?"
            yes="Yes, withdraw"
            onConfirm={async () => {
              await store.withdraw(asked.id)
              await load()
            }}
          />
        </>
      ) : open ? (
        <form
          aria-label="Ask to coach"
          onSubmit={async (e) => {
            e.preventDefault()
            setError('')
            try {
              await store.askToCoach(note.trim() || 'I want to coach.')
              setOpen(false)
              await load()
            } catch (err) {
              setError(dataError(err))
            }
          }}
        >
          <p>We check every coach before they take clients.</p>
          <p className="muted">You keep this account. Your own log stays yours.</p>
          <label>
            Tell us about your coaching (if you like)
            <textarea value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <span className="actions">
            <button className="primary">Send my request</button>
            <button type="button" className="link" onClick={() => setOpen(false)}>Cancel</button>
          </span>
        </form>
      ) : (
        <>
          {asked?.answer && <p>Our answer: {asked.answer}</p>}
          <p>Do you want to coach others? Ask us here. You don’t need a new account.</p>
          <button className="link" onClick={() => setOpen(true)}>I want to coach</button>
        </>
      )}
    </section>
  )
}

function SignOutAll({ onSignOutAll }: { onSignOutAll: () => Promise<void> }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <section aria-label="Sign out on all devices">
      <h3>Sign out on all devices</h3>
      <p>Lost your phone? This signs you out everywhere, this phone too.</p>
      {!asking ? (
        <button className="link" onClick={() => setAsking(true)}>Sign out on all devices</button>
      ) : (
        <span className="actions">
          <span>Sign out everywhere?</span>
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              setError('')
              try {
                await onSignOutAll()
              } catch {
                setError('Couldn’t sign out. Check your connection.')
                setBusy(false)
              }
            }}
          >
            Yes, sign out
          </button>
          <button className="link" disabled={busy} onClick={() => setAsking(false)}>Cancel</button>
        </span>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

function DeleteAccount({ store, onDeleted }: { store: DataStore; onDeleted: () => void }) {
  const [asking, setAsking] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <section aria-label="Delete my account">
      <h3>Delete my account</h3>
      <p>This removes your account, food log, workouts, weight and photos.</p>
      <p>It can't be undone. You may want to download your data first.</p>
      {!asking ? (
        <button className="link danger" onClick={() => setAsking(true)}>Delete my account</button>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            setBusy(true)
            setError('')
            try {
              await store.deleteMe()
              onDeleted()
            } catch (err) {
              setError(dataError(err))
              setBusy(false)
            }
          }}
        >
          <label>
            Type DELETE to say yes
            <input value={typed} autoComplete="off" onChange={(e) => setTyped(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <span className="actions">
            <button className="primary danger" disabled={busy || typed.trim() !== 'DELETE'}>
              {busy ? 'Deleting…' : 'Delete forever'}
            </button>
            <button
              type="button"
              className="link"
              onClick={() => {
                setAsking(false)
                setTyped('')
              }}
            >
              Cancel
            </button>
          </span>
        </form>
      )}
    </section>
  )
}

/** Who sees your data (T-092). Joining and stopping stay on the Progress tab. */
function CoachPart({ coach, onOpen }: { coach: CoachStore; onOpen?: () => void }) {
  const [link, setLink] = useState<{ name: string; since?: string | null } | null | undefined>(undefined)
  useEffect(() => {
    coach.myCoach().then(setLink, () => setLink(null))
  }, [coach])
  return (
    <section aria-label="Your coach">
      <h3>Your coach</h3>
      {link === undefined ? (
        <Skeleton cards={1} lines={1} />
      ) : link ? (
        <p>
          You share your data with <strong>{link.name}</strong>
          {link.since ? ` since ${day(link.since)}` : ''}.
        </p>
      ) : (
        <p>You have no coach. Nobody else sees your data.</p>
      )}
      {onOpen && (
        <button className="link" onClick={onOpen}>{link ? 'See what they see, or stop sharing' : 'Join a coach'}</button>
      )}
    </section>
  )
}

type MePage = 'settings' | 'security' | 'coach' | 'help' | 'privacy' | 'about'

/** The rows on Me, each opening its own page (T-211). */
const ME_PAGES: Record<MePage, { title: string; what: string; icon: ReactNode }> = {
  settings: { title: 'Settings', what: 'Look, motion, phone alerts and units.', icon: ICONS.settings },
  security: { title: 'Sign-in and security', what: 'Email, password and signing out.', icon: ICONS.security },
  coach: { title: 'Coach and family', what: 'Your coach, coaching others and your child.', icon: ICONS.people },
  help: { title: 'Help and feedback', what: 'Tell us what works and what doesn’t.', icon: ICONS.chat },
  privacy: { title: 'Your data and privacy', what: 'Your report, your rights and deleting your account.', icon: ICONS.shield },
  about: { title: 'About', what: 'Credits and what’s new.', icon: ICONS.info },
}

export function Account({
  store,
  onBack,
  onDeleted,
  who,
  onSignOut,
  onSignOutAll,
  security,
  onDetails,
  coach,
  onCoach,
  family,
  canCoach,
  units,
  alerts,
  gym,
  goalLine,
}: {
  store: DataStore
  /** "Lose fat · Veg" under the name, like the template (T-284). */
  goalLine?: string
  /** Absent on the Me tab, which needs no Back (T-101d). */
  onBack?: () => void
  /** Signs out on this phone (T-101d). */
  onSignOut?: () => void
  /** The name shown at the top of the Me tab, with "(coach)" for coaches. */
  who?: string
  /** Clears what this device keeps once the account is gone. */
  onDeleted: () => void
  /** Signs out on every device, this one too (T-090). */
  onSignOutAll?: () => Promise<void>
  /** Email, how they sign in, and changing them (T-091). */
  security?: SecurityProps
  /** Opens "Your details" (T-092). */
  onDetails?: () => void
  /** The person's coach link, shown read only; coaches have none (T-092). */
  coach?: CoachStore
  /** Opens the Progress tab, where joining and stopping happen. */
  onCoach?: () => void
  /** A teen's parent, or an adult's children (T-086). */
  family?: { store: FamilyStore; teen: boolean }
  /** Adults who aren't coaches can ask to become one (T-103). */
  canCoach?: boolean
  /** Join or leave a gym with its code (T-263). */
  gym?: GymStore
  /** kg or lb for gym weights (T-101). */
  units?: UnitsProps
  /** Opt-in phone alerts (T-163). */
  alerts?: { store: AlertStore; enable: () => Promise<PushResult> }
}) {
  const [page, setPage] = useState<MePage | null>(null)
  useSubPage(!!page)
  const open = (p: MePage | null) => {
    setPage(p)
    document.documentElement.scrollTop = 0
  }
  const hasCoachPart = !!(coach || canCoach || family)
  const version = (
    <p className="muted version">
      Version {__APP_VERSION__} · <a href="/changes.html" target="_blank" rel="noreferrer">What’s new</a>
    </p>
  )

  if (page) {
    return (
      <main className="log account">
        <button className="link back" aria-label="Back" onClick={() => open(null)}>Me</button>
        <h2 className="page-title">{ME_PAGES[page].title}</h2>
        {page === 'settings' && (
          <>
            <Look />
            <Motion />
            <WeekCount />
            {alerts && <PhoneAlerts {...alerts} />}
            {units && <Units {...units} />}
          </>
        )}
        {page === 'security' && (
          <>
            {security && <Security {...security} />}
            {onSignOutAll && <SignOutAll onSignOutAll={onSignOutAll} />}
          </>
        )}
        {page === 'coach' && (
          <>
            {coach && <CoachPart coach={coach} onOpen={onCoach} />}
            {canCoach && <CoachAsk store={store} />}
            {family && <FamilyPart store={family.store} teen={family.teen} />}
            {gym && <JoinGym store={gym} />}
          </>
        )}
        {page === 'help' && (
          <>
            <SendFeedback store={store} />
            {version}
          </>
        )}
        {page === 'privacy' && (
          <>
            <section aria-label="Your data and privacy">
              <p>
                <a href="/privacy.html" target="_blank" rel="noreferrer">Read our privacy policy</a>
                {' · '}
                <a href="/terms.html" target="_blank" rel="noreferrer">Terms of use</a>
              </p>
              <MyReport store={store} />
              <AskForChange store={store} />
            </section>
            <DeleteAccount store={store} onDeleted={onDeleted} />
          </>
        )}
        {page === 'about' && (
          <>
            <Credits />
            {version}
          </>
        )}
      </main>
    )
  }

  const rows: MePage[] = ['settings', ...(security || onSignOutAll ? (['security'] as const) : []), ...(hasCoachPart ? (['coach'] as const) : []), 'help', 'privacy', 'about']
  return (
    <main className="log account">
      {onBack && <button className="link back" onClick={onBack}>Back</button>}
      <h2 className="sr-only">Me</h2>
      {who && (
        <div className="me-head">
          <span className="me-avatar" aria-hidden="true">{who.trim().charAt(0).toUpperCase()}</span>
          <span className="me-text">
            <p className="me-name">{who}</p>
            {goalLine && <small className="me-goal">{goalLine}</small>}
          </span>
        </div>
      )}
      {onDetails && (
        // One tile you tap, like template page 17.
        <section aria-label="Your details" className="me-details">
          <button className="me-details-tile" aria-label="See and change your details" onClick={onDetails}>
            <strong>Your details</strong>
            <span className="muted">About you, health, training, goal and food.</span>
            <span className="chev" aria-hidden="true">›</span>
          </button>
        </section>
      )}
      <nav className="menu-card" aria-label="More about you and the app">
        {rows.map((id) => (
          <MenuRow key={id} id={`me-${id}`} title={ME_PAGES[id].title} what={ME_PAGES[id].what} icon={ME_PAGES[id].icon} onClick={() => open(id)} />
        ))}
      </nav>
      {onSignOut && (
        <section aria-label="Sign out">
          <button className="secondary" onClick={onSignOut}>Sign out</button>
        </section>
      )}
      {version}
    </main>
  )
}

/** The page as the app opens it: loads the data code, then shows the page. */
export function AccountTab({
  load,
  ...rest
}: {
  load: () => Promise<DataStore>
  onBack?: () => void
  onSignOut?: () => void
  who?: string
  onDeleted: () => void
  onSignOutAll?: () => Promise<void>
  security?: SecurityProps
  onDetails?: () => void
  coach?: CoachStore
  onCoach?: () => void
  family?: { store: FamilyStore; teen: boolean }
  goalLine?: string
  canCoach?: boolean
  gym?: GymStore
  units?: UnitsProps
  alerts?: { store: AlertStore; enable: () => Promise<PushResult> }
}) {
  const [store, setStore] = useState<DataStore | null>(null)
  useEffect(() => {
    void load().then(setStore)
  }, [load])
  return store ? <Account store={store} {...rest} /> : <main className="log account"><Skeleton cards={1} lines={1} /></main>
}
