import type { CoachAdvice } from '../engine/coach'
import { EVIDENCE, SURE_WORD, type EvidenceId } from '../engine/evidence'

/** "Why?" under a coach decision: what the studies say and how sure (T-230). */
export function WhyCard({ advice, evidence }: { advice?: CoachAdvice; evidence?: EvidenceId }) {
  const e = EVIDENCE[evidence ?? advice!.evidence]
  return (
    <details className="coach-why">
      <summary>Why?</summary>
      <ul>
        {e.says.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="muted">How sure: {SURE_WORD[e.sure]}</p>
      <p className="muted">Studies: {e.studies.join(', ')}</p>
    </details>
  )
}
