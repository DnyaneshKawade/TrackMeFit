// The months plan on Progress (spec T-232): the goal in simple phases, the
// week you are in, and an offer to move on when a phase ends. Kept on this
// phone. Nothing changes until the person taps.

import { useState } from 'react'
import { PHASE_DOES, PHASE_NAME, phaseNow, phasePlan, planLine, type Phase, type PlanGoal } from '../engine/phasePlan'
import { WhyCard } from '../coach/WeeklyCoach'

interface Saved {
  goal: PlanGoal
  plan: Phase[]
  index: number
  startedOn: string
  /** "Not yet" hides the move until this day. */
  snoozeTo?: string
}

const KEY = (userId: string) => `tmf-months-plan:${userId}`
const SNOOZE_DAYS = 7

function read(userId: string): Saved | null {
  try {
    const raw = localStorage.getItem(KEY(userId))
    return raw ? (JSON.parse(raw) as Saved) : null
  } catch {
    return null
  }
}
function write(userId: string, s: Saved | null) {
  try {
    if (s) localStorage.setItem(KEY(userId), JSON.stringify(s))
    else localStorage.removeItem(KEY(userId))
  } catch {
    // Private mode: the plan lasts for this visit only.
  }
}
const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10)

export function MonthsPlan({ userId, goal, weightKg, goalKg, today }: { userId: string; goal: PlanGoal; weightKg: number | null; goalKg: number | null; today: string }) {
  const [saved, setSaved] = useState<Saved | null>(() => read(userId))
  const save = (s: Saved | null) => {
    write(userId, s)
    setSaved(s)
  }

  if (!saved || saved.goal !== goal) {
    const plan = phasePlan(goal, weightKg, goalKg)
    return (
      <section className="months-plan" aria-label="Your months plan">
        <h3>Your months plan</h3>
        <p>{planLine(plan)}</p>
        <p className="muted">Good coaches plan in parts, with rests. You move on only when you tap.</p>
        <button className="primary" onClick={() => save({ goal, plan, index: 0, startedOn: today })}>
          Start this plan
        </button>
      </section>
    )
  }

  const now = phaseNow(saved.plan, saved.index, saved.startedOn, today)
  const snoozed = saved.snoozeTo !== undefined && today < saved.snoozeTo
  return (
    <section className="months-plan" aria-label="Your months plan">
      <h3>Your months plan</h3>
      <ol className="phase-row" aria-label="Phases">
        {saved.plan.map((p, i) => (
          <li key={i} className={i === now.index ? 'now' : i < now.index ? 'done' : ''} aria-current={i === now.index ? 'step' : undefined}>
            {PHASE_NAME[p.kind]} <span className="muted">{p.weeks} wk</span>
          </li>
        ))}
      </ol>
      <p>
        <strong>{PHASE_NAME[now.phase.kind]}</strong>: week {now.week} of {now.phase.weeks}. {PHASE_DOES[now.phase.kind]}
      </p>
      {now.moveOn && !snoozed && (
        <div className="phase-move" role="status">
          <p>
            <strong>{now.moveOn.title}</strong>
          </p>
          <p>{now.moveOn.reason}</p>
          <WhyCard evidence={now.moveOn.evidence} />
          <button className="primary" onClick={() => save({ ...saved, index: now.index + 1, startedOn: today, snoozeTo: undefined })}>
            Start it
          </button>{' '}
          <button className="link" onClick={() => save({ ...saved, snoozeTo: addDays(today, SNOOZE_DAYS) })}>
            Not yet
          </button>
        </div>
      )}
      {now.weeksLeft === 0 && !now.next && <p className="muted">Plan done. Well done! Start a new one when your goal changes.</p>}
      <button className="link" onClick={() => save(null)}>
        Start over
      </button>
    </section>
  )
}
