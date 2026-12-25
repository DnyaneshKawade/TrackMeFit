// "Ready-made plans" (spec T-135): 16 plans to pick from, the best fit first
// with its reasons. "Use this plan" opens it in the plan editor, so nothing
// is saved until the person saves it there.

import { useMemo } from 'react'
import { exerciseById } from './exercises'
import { bestPlan, READY_PLANS, readyChips, toPlan } from './readyPlans'
import type { TrainingAnswers } from './SuggestPlan'
import type { Plan } from './types'

export function ReadyPlans({ answers, age, onUse, onClose }: { answers?: TrainingAnswers; age?: number | null; onUse: (plan: Plan) => void; onClose: () => void }) {
  const best = useMemo(
    () =>
      bestPlan({
        days: answers?.trainingDays ?? 3,
        experience: answers?.experience ?? 'beginner',
        where: answers?.equipment ?? 'gym',
        age,
      }),
    [answers, age],
  )
  const list = [best.plan, ...READY_PLANS.filter((p) => p !== best.plan)]

  return (
    <section className="sheet ready-plans" aria-label="Ready-made plans">
      <header className="sheet-head">
        <h2>Ready-made plans</h2>
        <button className="link" onClick={onClose}>Close</button>
      </header>
      <p className="muted">Pick a plan. You can change it before you save.</p>
      <ul className="session-list">
        {list.map((p) => {
          const plan = toPlan(p)
          return (
            <li key={p.id} className={p === best.plan ? 'plan-card ready-tile best' : 'plan-card ready-tile'} aria-label={p.name}>
              {p === best.plan && <p className="badge">Best fit for you</p>}
              <h3>{p.name}</h3>
              <p className="chips-row" aria-label="Plan facts">
                {readyChips(p).map((c) => (
                  <span key={c} className="fact-chip">
                    {c}
                  </span>
                ))}
              </p>
              <details>
                <summary>See why and the days</summary>
                {p === best.plan && (
                  <ul className="reasons">
                    {best.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                )}
                <p className="muted">{p.line}</p>
                {plan.days.map((d) => (
                  <section key={d.dayIndex} aria-label={d.name} className="suggest-day">
                    <h4>{d.name}</h4>
                    <ul className="session-list">
                      {d.exercises.map((e) => (
                        <li key={e.exerciseId}>
                          {exerciseById.get(e.exerciseId)?.name} <span className="muted">· {e.sets} × {e.repMin}–{e.repMax}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </details>
              <button className={p === best.plan ? 'primary' : 'secondary'} aria-label={`Use ${p.name}`} onClick={() => onUse(plan)}>
                Use this plan
              </button>
            </li>
          )
        })}
      </ul>
      <p className="muted">A plan opens in the plan editor. Nothing is saved until you save it there.</p>
    </section>
  )
}
