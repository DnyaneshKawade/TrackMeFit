// The Feedback page (spec T-140a): notes people sent from Me, newest first,
// and how many people come back in their second and fourth week. Also how
// each set rule did (T-178).

import { useEffect, useState } from 'react'
import { adminError, FEEDBACK_PAGE, type AdminService, type ComeBackWeek, type FeedbackRow, type GrowthCounts, type RuleCount } from './service'
import { ruleName } from './ruleNames'

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const KIND: Record<FeedbackRow['kind'], string> = { problem: 'Something is wrong', idea: 'Idea', other: 'Other' }
/** "3 of 5", or "Not yet" before anyone's week has passed. */
const back = (n: number, of: number) => (of ? `${n} of ${of}` : 'Not yet')
/** "12 of 40 (30%)". */
const share = (n: number, of: number) => (of ? `${n} of ${of} (${Math.round((n / of) * 100)}%)` : '0')

function Growth({ g }: { g: GrowthCounts }) {
  const steps: [string, string][] = [
    ['Joined', `${g.joined}`],
    ['Finished setup', share(g.setUp, g.joined)],
    ['Logged food', share(g.loggedFood, g.joined)],
    ['Logged a workout', share(g.loggedWorkout, g.joined)],
    ['Logged a weight', share(g.loggedWeight, g.joined)],
    ['Came back in week 2', back(g.backWeek2, g.reachedWeek2)],
  ]
  const use: [string, string][] = [
    ['Meal plans', share(g.mealPlans, g.people)],
    ['Progress photos', share(g.photos, g.people)],
    ['With a coach', share(g.coached, g.people)],
    ['Follow a friend', share(g.friends, g.people)],
  ]
  const table = (label: string, rows: [string, string][]) => (
    <table aria-label={label}>
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <th scope="row">{k}</th>
            <td>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
  return (
    <>
      <p className="muted">People who joined in the last 30 days. How far did they get?</p>
      {table('Steps after joining', steps)}
      <p className="muted">Everyone, and how many use each part.</p>
      {table('Parts people use', use)}
    </>
  )
}

export function Feedback({ service }: { service: AdminService }) {
  const [weeks, setWeeks] = useState<ComeBackWeek[] | null>(null)
  const [rules, setRules] = useState<RuleCount[] | null>(null)
  const [growth, setGrowth] = useState<GrowthCounts | null>(null)
  const [rows, setRows] = useState<FeedbackRow[] | null>(null)
  const [more, setMore] = useState(false)
  const [error, setError] = useState('')

  const load = async (after?: FeedbackRow) => {
    setError('')
    try {
      const page = await service.feedback(after)
      setRows((old) => (after ? [...(old ?? []), ...page] : page))
      setMore(page.length === FEEDBACK_PAGE)
    } catch (e) {
      setError(adminError(e))
    }
  }
  useEffect(() => {
    void load()
    service.comeBack().then(setWeeks, (e) => setError(adminError(e)))
    service.rules().then(setRules, (e) => setError(adminError(e)))
    service.growth().then(setGrowth, (e) => setError(adminError(e)))
  }, [service]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      <section aria-label="Growth">
        <h3>Growth</h3>
        {growth ? <Growth g={growth} /> : <p className="muted">Loading…</p>}
      </section>
      <section aria-label="Who comes back">
        <h3>Who comes back</h3>
        <p className="muted">People who log food, a workout or their weight again. Counts only, by the week they joined.</p>
        {weeks === null ? (
          <p className="muted">Loading…</p>
        ) : weeks.length === 0 ? (
          <p className="muted">Nobody joined in the last 8 weeks.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th scope="col">Joined in the week of</th>
                <th scope="col">Joined</th>
                <th scope="col">Back in week 2</th>
                <th scope="col">Back in week 4</th>
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.weekStart}>
                  <td>{day(w.weekStart)}</td>
                  <td>{w.joined}</td>
                  <td>{back(w.back2, w.reached2)}</td>
                  <td>{back(w.back4, w.reached4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section aria-label="Set rules">
        <h3>Set rules</h3>
        <p className="muted">Which rule changed sets after each workout, in the last 90 days. Counts only.</p>
        <p className="muted">Stronger, same and weaker show the next workout after an applied change.</p>
        {rules === null ? (
          <p className="muted">Loading…</p>
        ) : rules.length === 0 ? (
          <p className="muted">No workouts with answers yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th scope="col">Rule</th>
                <th scope="col">Used</th>
                <th scope="col">Applied</th>
                <th scope="col">Stronger</th>
                <th scope="col">Same</th>
                <th scope="col">Weaker</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => (
                <tr key={r.rule}>
                  <td>{ruleName(r.rule)}</td>
                  <td>{r.fired}</td>
                  <td>{r.applied}</td>
                  <td>{r.nextUp}</td>
                  <td>{r.nextSame}</td>
                  <td>{r.nextDown}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section aria-label="Feedback">
        <h3>Feedback</h3>
        {rows === null ? (
          <p className="muted">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="muted">No feedback yet.</p>
        ) : (
          <ul className="requests" aria-label="Feedback notes">
            {rows.map((f) => (
              <li key={f.id}>
                <p>
                  <strong>{KIND[f.kind]}</strong> · {f.name || f.email} · {day(f.createdAt)}
                </p>
                <p>{f.note}</p>
              </li>
            ))}
          </ul>
        )}
        {more && rows && (
          <button className="secondary" onClick={() => void load(rows[rows.length - 1])}>
            Show more
          </button>
        )}
      </section>
    </>
  )
}
