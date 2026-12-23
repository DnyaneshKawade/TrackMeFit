// The badge shelf on Progress (spec T-217). Badges are worked out from the
// person's data and also kept on this phone, so one never disappears.

import { ShareWin } from '../share/ShareWin'
import { useEffect, useState } from 'react'
import { earnedBadges, hasFullWeek, shelf, type Badge } from '../engine/badges'
import type { WeighIn } from '../engine/diet'
import type { LogStore } from '../log/types'
import type { ChallengeStore } from '../challenges/store'
import '../challenges/challenges.css'

/** Days of food read to look for a full week. */
const FOOD_DAYS = 120

const keyFor = (userId: string) => `tmf-badges:${userId}`
function readKept(userId: string): Set<string> {
  try {
    const raw = localStorage.getItem(keyFor(userId))
    return new Set(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set()
  }
}
function keep(userId: string, ids: Set<string>) {
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify([...ids]))
  } catch {
    // Private mode: the shelf still shows what the data says.
  }
}

const shiftIso = (iso: string, days: number) => new Date(Date.parse(iso + 'T00:00:00Z') + days * 86_400_000).toISOString().slice(0, 10)

export function Badges({
  userId,
  weighIns,
  goal,
  log,
  workoutCount,
  challenges,
  today,
}: {
  userId: string
  weighIns: WeighIn[] | null
  goal: 'lose' | 'gain' | null
  log?: LogStore
  workoutCount?: () => Promise<number>
  challenges?: ChallengeStore
  today: string
}) {
  const [earned, setEarned] = useState<Set<string>>(() => readKept(userId))
  const [open, setOpen] = useState<Badge | null>(null)

  useEffect(() => {
    if (!weighIns) return
    let live = true
    void (async () => {
      const [first, food, workouts, won] = await Promise.all([
        log?.firstLoggedOn ? log.firstLoggedOn().catch(() => null) : Promise.resolve(null),
        log?.listRange ? log.listRange(shiftIso(today, -FOOD_DAYS), today).catch(() => []) : Promise.resolve([]),
        workoutCount ? workoutCount().catch(() => null) : Promise.resolve(null),
        challenges ? challenges.everWon().catch(() => false) : Promise.resolve(false),
      ])
      const now = earnedBadges({ foodStarted: first !== null || food.length > 0, fullWeek: hasFullWeek(food.map((e) => e.loggedOn)), workouts, weighIns, goal, challengeWon: won })
      if (!live) return
      setEarned((old) => {
        const all = new Set([...old, ...now])
        if (all.size !== old.size) keep(userId, all)
        return all.size === old.size ? old : all
      })
    })()
    return () => {
      live = false
    }
  }, [userId, weighIns, goal, log, workoutCount, challenges, today])

  const items = shelf(earned)
  const count = items.filter((b) => b.earned).length
  return (
    <section aria-label="Badges" className="badges">
      <header className="sheet-head">
        <h3>Badges</h3>
        <span className="muted">
          {count} of {items.length}
        </span>
      </header>
      <ul className="badge-shelf">
        {items.map(({ badge, earned: got }) => (
          <li key={badge.id}>
            <button
              className={`badge${got ? ' got' : ''}`}
              aria-label={`${badge.name}${got ? ', earned' : ', not yet'}`}
              aria-expanded={open?.id === badge.id}
              onClick={() => setOpen(open?.id === badge.id ? null : badge)}
            >
              <span className="badge-emoji" aria-hidden="true">{badge.emoji}</span>
              <span className="badge-name">{badge.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <div className="badge-how">
          <p role="status">{earned.has(open.id) ? `“${open.name}” earned. Well done!` : `Not yet. ${open.how}`}</p>
          {earned.has(open.id) && <ShareWin card={{ emoji: open.emoji, title: open.name, line: 'A new badge for me. Small steps add up.' }} />}
        </div>
      )}
    </section>
  )
}
