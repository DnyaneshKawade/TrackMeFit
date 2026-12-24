// Friends (spec T-145): share your friend code, ask to follow someone,
// allow or refuse people who ask, and see a friend's workouts.

import { EmptyArt } from '../ui/EmptyArt'
import { useEffect, useState } from 'react'
import { workoutText, type ShareExercise } from '../engine/shareText'
import { useWeightUnit } from '../settings/units'
import { cardioById } from '../training/cardio'
import { exerciseById } from '../training/exercises'
import { FEED_PAGE, FRIEND_PAGE, friendError, type CheerNote, type FeedItem, type Friend, type FriendStore, type FriendWorkout } from './store'
import { dayWord } from './dayWord'
import { Skeleton } from '../ui/Skeleton'

const info = (id: string): ShareExercise => {
  const c = cardioById.get(id)
  if (c) return { name: c.name, cardio: true }
  const e = exerciseById.get(id)
  return e ? { name: e.name, assisted: e.assisted } : { name: 'Their own exercise' }
}

/** The workout as lines, without the closing "Logged with" line. */
function workoutLines(w: FriendWorkout, unit: ReturnType<typeof useWeightUnit>): string {
  const sets = w.sets.map((s, i) => ({
    exerciseId: s.exerciseId,
    setIndex: i,
    weightKg: s.weightKg,
    reps: s.reps,
    rir: null,
    ...(s.tag ? { tag: s.tag } : {}),
    ...(s.durationSec ? { seconds: s.durationSec } : {}),
    ...(s.distanceKm ? { distanceKm: s.distanceKm } : {}),
  }))
  return workoutText({ name: w.name, performedOn: w.performedOn, sets }, info, unit).split('\n').slice(0, -1).join('\n')
}

function FriendWorkouts({ store, friend, onBack }: { store: FriendStore; friend: Friend; onBack: () => void }) {
  const unit = useWeightUnit()
  const [list, setList] = useState<FriendWorkout[] | null>(null)
  const [more, setMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const load = async (before?: string) => {
    setError(null)
    try {
      const page = await store.workouts(friend.friendId, before)
      setList((old) => (before ? [...(old ?? []), ...page] : page))
      setMore(page.length === FRIEND_PAGE)
    } catch (e) {
      setError(friendError(e))
    }
  }
  useEffect(() => {
    void load()
  }, [friend.friendId]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-label={`${friend.name}’s workouts`}>
      <button className="link" onClick={onBack}>← Back to friends</button>
      <h3>{friend.name}’s workouts</h3>
      {error && <p className="error" role="alert">{error}</p>}
      {list === null ? (
        !error && <Skeleton cards={1} lines={1} />
      ) : list.length === 0 ? (
        <p className="muted">No workouts yet.</p>
      ) : (
        <ul className="friend-workouts">
          {list.map((w) => (
            <li key={w.id} className="friend-workout">{workoutLines(w, unit)}</li>
          ))}
        </ul>
      )}
      {more && list && (
        <button className="secondary" onClick={() => void load(list[list.length - 1].performedOn)}>Show older</button>
      )}
    </section>
  )
}


/** "today", "yesterday" or "20 Dec", for inside a sentence. */
const when = (iso: string) => {
  const d = dayWord(iso)
  return d === 'Today' || d === 'Yesterday' ? d.toLowerCase() : d
}

/** Friends' workouts, newest first, each with a 👏 (T-215). */
function Feed({ store }: { store: FriendStore }) {
  const [items, setItems] = useState<FeedItem[] | null>(null)
  const [more, setMore] = useState(false)
  const [cheersForMe, setCheersForMe] = useState<CheerNote[]>([])
  const [error, setError] = useState<string | null>(null)
  const load = async (before?: string) => {
    try {
      const page = await store.feed(before)
      setItems((old) => (before ? [...(old ?? []), ...page] : page))
      setMore(page.length === FEED_PAGE)
    } catch (e) {
      setError(friendError(e))
      setItems((old) => old ?? [])
    }
  }
  useEffect(() => {
    void load()
    store.cheersForMe().then(setCheersForMe, () => setCheersForMe([]))
  }, [store]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = async (item: FeedItem) => {
    const on = !item.cheered
    // Show it at once; put it back if the server says no.
    const flip = (cheered: boolean) => setItems((list) => list?.map((x) => (x.sessionId === item.sessionId ? { ...x, cheered, cheers: x.cheers + (cheered ? 1 : -1) } : x)) ?? null)
    flip(on)
    try {
      await store.cheer(item.sessionId, on)
    } catch (e) {
      flip(!on)
      setError(friendError(e))
    }
  }

  return (
    <>
      {cheersForMe.length > 0 && (
        <section aria-label="Cheers for you" className="cheers-for-you">
          <h3>Cheers for you</h3>
          <ul>
            {cheersForMe.slice(0, 5).map((c, i) => (
              <li key={i}>
                👏 <strong>{c.name}</strong> cheered your {c.title} from {when(c.performedOn)}.
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-label="Friends’ workouts">
        <h3>Friends’ workouts</h3>
        {error && <p className="error" role="alert">{error}</p>}
        {items === null ? (
          <Skeleton cards={1} lines={1} />
        ) : items.length === 0 ? (
          <div className="empty">
            <EmptyArt kind="friends" />
            <p className="muted">When friends you follow finish a workout, it shows here. You can cheer them with one tap.</p>
          </div>
        ) : (
          <ul className="feed">
            {items.map((w) => (
              <li key={w.sessionId} className="feed-item">
                <span className="feed-avatar" aria-hidden="true">{w.name.slice(0, 1).toUpperCase()}</span>
                <span className="feed-text">
                  <strong>{w.name}</strong> did {w.title === 'Workout' ? 'a workout' : w.title}
                  <span className="muted feed-when"> · {dayWord(w.performedOn)}</span>
                  <span className="muted feed-what">
                    {w.setCount} {w.setCount === 1 ? 'set' : 'sets'}: {w.exerciseIds.map((id) => info(id).name).join(', ')}
                  </span>
                </span>
                <button className={`cheer${w.cheered ? ' on' : ''}`} aria-pressed={w.cheered} aria-label={`Cheer ${w.name}’s workout`} onClick={() => void toggle(w)}>
                  👏{w.cheers > 0 && <span className="cheer-count"> {w.cheers}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {more && items && (
          <button className="secondary" onClick={() => void load(items[items.length - 1].performedOn)}>Show older</button>
        )}
      </section>
    </>
  )
}

export function Friends({ store, onClose }: { store: FriendStore; onClose: () => void }) {
  const [code, setCode] = useState<string | null>(null)
  const [friends, setFriends] = useState<Friend[] | null>(null)
  const [typed, setTyped] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState<Friend | null>(null)

  const reload = () => store.list().then(setFriends, (e) => setError(friendError(e)))
  useEffect(() => {
    store.myCode().then(setCode, (e) => setError(friendError(e)))
    void reload()
  }, [store]) // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (work: () => Promise<unknown>, done: string | null = null) => {
    setBusy(true)
    setError(null)
    setNote(null)
    try {
      await work()
      setNote(done)
      await reload()
      return true
    } catch (e) {
      setError(friendError(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  const share = async () => {
    const text = `Follow my workouts on Track Me Fit. My friend code is ${code}.`
    if (navigator.share) {
      try {
        await navigator.share({ text })
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      setNote('Copied. Paste it in WhatsApp or any chat.')
    } catch {
      setNote(`Your code is ${code}.`)
    }
  }

  const asks = friends?.filter((f) => f.direction === 'follower' && f.status === 'asked') ?? []
  const following = friends?.filter((f) => f.direction === 'following') ?? []
  const followers = friends?.filter((f) => f.direction === 'follower' && f.status === 'allowed') ?? []

  return (
    <main className="log friends">
      <header className="sheet-head">
        <h2>Friends</h2>
        <button className="link" onClick={onClose}>Close</button>
      </header>
      {open ? (
        <FriendWorkouts store={store} friend={open} onBack={() => setOpen(null)} />
      ) : (
        <>
          <p className="muted">Friends see your workouts only. Never your food, weight or photos.</p>
          <Feed store={store} />
          {error && <p className="error" role="alert">{error}</p>}
          {note && <p role="status">{note}</p>}
          <section aria-label="Your friend code">
            <h3>Your friend code</h3>
            <p className="friend-code">{code ?? '…'}</p>
            <button className="secondary" disabled={!code} onClick={() => void share()}>Share my code</button>
          </section>
          <form
            aria-label="Add a friend"
            className="form"
            onSubmit={(e) => {
              e.preventDefault()
              void run(() => store.follow(typed), 'Asked. You will see their workouts once they allow it.').then((ok) => ok && setTyped(''))
            }}
          >
            <label className="field">
              <span>Friend code</span>
              <input value={typed} autoCapitalize="characters" maxLength={12} onChange={(e) => setTyped(e.target.value)} />
            </label>
            <button className="primary" disabled={busy || typed.replace(/[^A-Za-z0-9]/g, '').length < 8}>Ask to follow</button>
          </form>
          {asks.length > 0 && (
            <section aria-label="Want to follow you">
              <h3>Want to follow you</h3>
              <ul className="results">
                {asks.map((f) => (
                  <li key={f.linkId} className="exercise-row">
                    <span className="result-name">{f.name}</span>
                    <button className="secondary" disabled={busy} aria-label={`Allow ${f.name}`} onClick={() => void run(() => store.answer(f.linkId, true), `${f.name} can now see your workouts.`)}>Allow</button>
                    <button className="link" disabled={busy} aria-label={`Say no to ${f.name}`} onClick={() => void run(() => store.answer(f.linkId, false))}>No</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-label="You follow">
            <h3>You follow</h3>
            {friends === null ? (
              <Skeleton cards={1} lines={1} />
            ) : following.length === 0 ? (
              <p className="muted">Ask a friend for their code to follow them.</p>
            ) : (
              <ul className="results">
                {following.map((f) => (
                  <li key={f.linkId} className="exercise-row">
                    {f.status === 'allowed' ? (
                      <button className="result-name link" onClick={() => setOpen(f)}>{f.name}</button>
                    ) : (
                      <span className="result-name">{f.name} <span className="muted">· waiting for them to allow</span></span>
                    )}
                    <button className="link" disabled={busy} aria-label={`Unfollow ${f.name}`} onClick={() => void run(() => store.end(f.linkId))}>Unfollow</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {followers.length > 0 && (
            <section aria-label="Follow you">
              <h3>Follow you</h3>
              <ul className="results">
                {followers.map((f) => (
                  <li key={f.linkId} className="exercise-row">
                    <span className="result-name">{f.name}</span>
                    <button className="link" disabled={busy} aria-label={`Remove ${f.name}`} onClick={() => void run(() => store.end(f.linkId), `${f.name} can no longer see your workouts.`)}>Remove</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  )
}
