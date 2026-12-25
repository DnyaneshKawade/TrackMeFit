import { weekReview } from '../engine/coachReplies'
import type { ClientSummary } from '../engine/attention'

/** A client's last 7 days on one screen (T-286): food days, calories,
 * protein, workouts and weight, each as a number tile. */
export function WeekReview({ client }: { client: ClientSummary }) {
  const tiles = weekReview(client)
  return (
    <section className="week-review" aria-label="This week">
      <h3>This week</h3>
      <ul className="review-tiles">
        {tiles.map((t) => (
          <li key={t.label} className={t.good ? 'good' : 'watch'} aria-label={`${t.label}: ${t.value}, ${t.note}${t.good ? '' : '. Look at this'}`}>
            <span className="tile-k">{t.label}</span>
            <strong>{t.value}</strong>
            <small>{t.note}</small>
          </li>
        ))}
      </ul>
    </section>
  )
}
