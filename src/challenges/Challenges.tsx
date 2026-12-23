// Challenges on the Progress tab (spec T-216): join a ready-made goal, see
// how far along you are, and see friends doing the same one.

import { ShareWin } from '../share/ShareWin'
import { EmptyArt } from '../ui/EmptyArt'
import { useEffect, useState } from 'react'
import { CHALLENGES, challengeById, endOf, progressOf, type Challenge, type ChallengeData } from '../engine/challenges'
import type { LogStore } from '../log/types'
import type { WeighIn } from '../engine/diet'
import type { SessionSummary } from '../training/types'
import type { ChallengeStore, FriendChallenge, Joined } from './store'
import './challenges.css'

interface Props {
  store: ChallengeStore
  log?: LogStore
  weighIns: WeighIn[] | null
  workoutSummaries?: (from: string, to: string) => Promise<SessionSummary[]>
  today: string
}

/** Food days, workouts and weigh-ins from the earliest start to today. */
async function dataFrom(from: string, today: string, log: LogStore | undefined, weighIns: WeighIn[], summaries: Props['workoutSummaries']): Promise<ChallengeData> {
  const [food, workouts] = await Promise.all([
    log?.listRange ? log.listRange(from, today).catch(() => []) : Promise.resolve([]),
    summaries ? summaries(from, today).catch(() => []) : Promise.resolve([]),
  ])
  return {
    foodDays: new Set(food.map((e) => e.loggedOn)),
    workoutDates: workouts.filter((w) => !w.skipped).map((w) => w.performedOn),
    weighInDays: new Set(weighIns.map((w) => w.date)),
  }
}

export function Challenges({ store, log, weighIns, workoutSummaries, today }: Props) {
  const [mine, setMine] = useState<Joined[] | null>(null)
  const [friends, setFriends] = useState<FriendChallenge[]>([])
  const [error, setError] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)
  const [busy, setBusy] = useState(false)

  // Load my challenges, work out progress on the phone and save any change.
  const refresh = async () => {
    try {
      const list = await store.mine()
      if (list.length > 0 && weighIns) {
        const from = list.reduce((m, j) => (j.startedOn < m ? j.startedOn : m), today)
        const data = await dataFrom(from, today, log, weighIns, workoutSummaries)
        for (const j of list) {
          const c = challengeById.get(j.challengeId)
          if (!c || j.state !== 'going') continue
          const p = progressOf(c, j.startedOn, today, data)
          if (p.done !== j.done || p.state !== j.state) {
            j.done = p.done
            j.state = p.state
            await store.save(j).catch(() => {})
          }
        }
      }
      setMine(list)
      setError(null)
    } catch {
      setMine([])
      setError('Couldn’t load your challenges. Check your connection.')
    }
  }
  useEffect(() => {
    if (weighIns) void refresh()
  }, [store, weighIns, today]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    store.friends().then(setFriends, () => setFriends([]))
  }, [store])

  const join = async (c: Challenge) => {
    setBusy(true)
    try {
      await store.join({ challengeId: c.id, startedOn: today, endsOn: endOf(c, today), target: c.target, done: 0, state: 'going' })
      setPicking(false)
      await refresh()
    } catch {
      setError('Couldn’t join. Try again.')
    } finally {
      setBusy(false)
    }
  }
  const leave = async (j: Joined) => {
    setBusy(true)
    try {
      await store.leave(j.challengeId, j.startedOn)
      setMine((m) => m?.filter((x) => x !== j) ?? null)
    } catch {
      setError('Couldn’t leave. Try again.')
    } finally {
      setBusy(false)
    }
  }

  if (mine === null) return null
  // Going ones, and ones that finished in the last week.
  const weekAgo = new Date(Date.parse(today) - 7 * 86_400_000).toISOString().slice(0, 10)
  const shown = mine.filter((j) => j.state === 'going' || j.endsOn >= weekAgo).slice(0, 6)
  const goingIds = new Set(mine.filter((j) => j.state === 'going').map((j) => j.challengeId))
  const canJoin = CHALLENGES.filter((c) => !goingIds.has(c.id))
  // Friends' challenges I'm not in yet, one row per challenge.
  const friendOnly = new Map<string, FriendChallenge[]>()
  for (const f of friends) if (!goingIds.has(f.challengeId) && f.state === 'going') friendOnly.set(f.challengeId, [...(friendOnly.get(f.challengeId) ?? []), f])

  return (
    <section aria-label="Challenges" className="challenges">
      <header className="sheet-head">
        <h3>Challenges</h3>
        {!picking && canJoin.length > 0 && (
          <button className="link" onClick={() => setPicking(true)}>
            + Join one
          </button>
        )}
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {shown.length === 0 && !picking && (
        <div className="empty">
          <EmptyArt kind="goal" />
          <p className="muted">A challenge gives you a small goal for the next few weeks. Friends can join too.</p>
        </div>
      )}
      <ul className="challenge-list">
        {shown.map((j) => {
          const c = challengeById.get(j.challengeId)
          if (!c) return null
          const pct = Math.round((j.done / j.target) * 100)
          const also = friends.filter((f) => f.challengeId === j.challengeId)
          const daysLeft = Math.max(0, Math.round((Date.parse(j.endsOn) - Date.parse(today)) / 86_400_000))
          return (
            <li key={`${j.challengeId}@${j.startedOn}`} className={`challenge ${j.state}`}>
              <span className="challenge-emoji" aria-hidden="true">{j.state === 'won' ? '🏆' : c.emoji}</span>
              <div className="challenge-body">
                <strong>{c.title}</strong>
                <span className="bar" role="progressbar" aria-label={`${c.title} progress`} aria-valuemin={0} aria-valuemax={j.target} aria-valuenow={j.done}>
                  <span style={{ width: `${pct}%` }} />
                </span>
                <span className="muted">
                  {j.state === 'won' ? `Done: ${j.done} of ${j.target}. Well done!` : j.state === 'ended' ? `Ended at ${j.done} of ${j.target}.` : `${j.done} of ${j.target}. ${daysLeft === 0 ? 'Last day.' : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left.`}`}
                </span>
                {also.length > 0 && (
                  <span className="challenge-friends">
                    Also doing it: {also.map((f) => `${f.name} ${f.done}/${f.target}`).join(', ')}
                  </span>
                )}
              </div>
              {j.state === 'won' && <ShareWin card={{ emoji: '🏆', title: c.title, line: 'Challenge done! Small steps add up.' }} />}
              {j.state === 'going' ? (
                <button className="link" disabled={busy} onClick={() => void leave(j)} aria-label={`Leave ${c.title}`}>
                  Leave
                </button>
              ) : (
                j.state === 'ended' && (
                  <button className="link" disabled={busy} onClick={() => void join(c)} aria-label={`Start ${c.title} again`}>
                    Start again
                  </button>
                )
              )}
            </li>
          )
        })}
      </ul>

      {[...friendOnly].map(([id, list]) => {
        const c = challengeById.get(id)
        if (!c) return null
        return (
          <p key={id} className="challenge-invite">
            <span>
              {c.emoji} {list.map((f) => f.name).join(', ')} {list.length === 1 ? 'is' : 'are'} doing “{c.title}”.
            </span>
            <button className="secondary" disabled={busy} onClick={() => void join(c)} aria-label={`Join ${c.title} too`}>
              Join too
            </button>
          </p>
        )
      })}

      {picking && (
        <div className="challenge-pick menu-card" role="group" aria-label="Pick a challenge">
          {canJoin.map((c) => (
            <button key={c.id} className="menu-row" disabled={busy} onClick={() => void join(c)} aria-label={`Join ${c.title}`}>
              <span className="challenge-emoji" aria-hidden="true">{c.emoji}</span>
              <span className="menu-row-text">
                <span className="menu-row-title">{c.title}</span>
                <span className="menu-row-what">{c.what}</span>
              </span>
              <span className="menu-row-go" aria-hidden="true">+</span>
            </button>
          ))}
          <button className="link" onClick={() => setPicking(false)}>
            Not now
          </button>
        </div>
      )}
    </section>
  )
}
