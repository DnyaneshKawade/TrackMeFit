// Grey placeholder shapes while a screen loads (spec T-252). They show the
// screen's shape at once, so waiting feels shorter than a "Loading…" line.
// Screen readers still hear "Loading…".

/** `lines` short rows under one title and `cards` card blocks. */
export function Skeleton({ cards = 2, lines = 2 }: { cards?: number; lines?: number }) {
  return (
    <div className="skeleton" role="status" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div className="sk sk-title" aria-hidden="true" />
      {Array.from({ length: cards }, (_, i) => (
        <div key={`c${i}`} className="sk sk-card" aria-hidden="true" />
      ))}
      {Array.from({ length: lines }, (_, i) => (
        <div key={`l${i}`} className="sk sk-line" aria-hidden="true" />
      ))}
    </div>
  )
}
