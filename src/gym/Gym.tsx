// Gym screens (spec T-263). The owner's "Your gym" on the Clients tab, and
// "Your gym" for a member on the Coach and family page. Owners see only use
// of the app, never food, weight or workouts.

import { useEffect, useState } from 'react'
import { gymSummary, type GymMember } from '../engine/gymDashboard'
import { useFeature } from '../features'
import { Skeleton } from '../ui/Skeleton'
import { showCode, type GymStore, type MyGym } from './store'
import './gym.css'

const LABEL = { 'at-risk': 'May leave soon', slipping: 'Using it less', new: 'Not started yet', active: 'Active' } as const

/** The owner's gym: make it, share its code, see who needs a call. */
export function GymOwner({ store, today }: { store: GymStore; today: string }) {
  const on = useFeature('gyms')
  const [gym, setGym] = useState<MyGym | null | undefined>(undefined)
  const [members, setMembers] = useState<GymMember[]>([])
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)

  useEffect(() => {
    if (!on) return
    store.myGym().then(
      (g) => {
        setGym(g)
        if (g) store.dashboard().then(setMembers, () => setError('Couldn’t load your members. Check your connection.'))
      },
      () => {
        setGym(null)
        setError('Couldn’t load your gym. Check your connection.')
      },
    )
  }, [store, on])

  if (!on) return null
  if (gym === undefined) return <Skeleton cards={1} lines={1} />

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) return setError('Write your gym’s name.')
    setError(null)
    try {
      const code = await store.saveGym(name)
      setGym({ name: name.trim(), code, members: members.length })
    } catch {
      setError('Couldn’t save. Check your connection and try again.')
    }
  }
  const remove = async (id: string) => {
    try {
      await store.remove(id)
      setMembers((list) => list.filter((m) => m.id !== id))
      setRemoving(null)
    } catch {
      setError('Couldn’t remove. Check your connection.')
    }
  }

  if (!gym)
    return (
      <section className="gym" aria-label="Your gym">
        <h3>Run a gym?</h3>
        <p className="muted">Make your gym here. Members join with its code. You see who uses the app, never their food or weight.</p>
        <form onSubmit={save}>
          <label className="field">
            <span>Gym name</span>
            <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary">Make my gym</button>
        </form>
      </section>
    )

  const sum = gymSummary(members, today)
  return (
    <section className="gym" aria-label="Your gym">
      <h3>{gym.name}</h3>
      <p>
        Members join with this code: <strong className="gym-code">{showCode(gym.code)}</strong>
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="gym-count" role="status">
        <strong>{sum.active}</strong> of {sum.total} members used the app on 3 or more days this week.
      </p>
      {sum.needHelp.length > 0 ? (
        <>
          <h4>Who needs a call</h4>
          <ul className="gym-list">
            {sum.needHelp.map((n) => (
              <li key={n.member.id} aria-label={n.member.name}>
                <span className={`gym-tag ${n.state}`}>{LABEL[n.state]}</span> <strong>{n.member.name}</strong>
                <span className="muted"> {n.reason}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        sum.total > 0 && <p className="muted">Everyone is using the app well this week.</p>
      )}
      {sum.total > 0 && (
        <details>
          <summary>All members</summary>
          <ul className="gym-list">
            {members.map((m) => (
              <li key={m.id}>
                {m.name}{' '}
                {removing === m.id ? (
                  <>
                    <span>Remove {m.name}?</span> <button className="link" onClick={() => void remove(m.id)}>Yes, remove</button>{' '}
                    <button className="link" onClick={() => setRemoving(null)}>Cancel</button>
                  </>
                ) : (
                  <button className="link" onClick={() => setRemoving(m.id)}>Remove</button>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

/** A member's gym: join with a code, or leave. */
export function JoinGym({ store }: { store: GymStore }) {
  const on = useFeature('gyms')
  const [gym, setGym] = useState<string | null | undefined>(undefined)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (!on) return
    store.membership().then(setGym, () => setGym(null))
  }, [store, on])
  if (!on || gym === undefined) return null

  const join = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) return setError('Enter the code your gym gave you.')
    setError(null)
    try {
      setGym(await store.join(code))
      setCode('')
    } catch {
      setError('That code didn’t work. Check it with your gym.')
    }
  }
  const leave = async () => {
    try {
      await store.leave()
      setGym(null)
      setLeaving(false)
    } catch {
      setError('Couldn’t leave. Check your connection.')
    }
  }

  return (
    <section className="gym" aria-label="Your gym">
      <h3>Your gym</h3>
      {gym ? (
        <>
          <p>
            You are a member of <strong>{gym}</strong>.
          </p>
          <p className="muted">Your gym sees your first name and days of use. Never your food, weight or workouts.</p>
          {leaving ? (
            <p>
              Leave {gym}? <button className="link" onClick={() => void leave()}>Yes, leave</button>{' '}
              <button className="link" onClick={() => setLeaving(false)}>Cancel</button>
            </p>
          ) : (
            <button className="link" onClick={() => setLeaving(true)}>Leave this gym</button>
          )}
        </>
      ) : (
        <form onSubmit={join}>
          <p className="muted">Does your gym use Track Me Fit? Join with its code. Your gym sees only your first name and days of use.</p>
          <label className="field">
            <span>Gym code</span>
            <input value={code} maxLength={12} autoCapitalize="characters" onChange={(e) => setCode(e.target.value)} />
          </label>
          <button className="primary">Join</button>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
