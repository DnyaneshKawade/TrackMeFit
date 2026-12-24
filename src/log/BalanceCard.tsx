// "Balance a big day" on Today (spec T-269): kind words, one choice.

import type { BalanceOffer } from '../engine/balance'
import { WhyCard } from '../coach/WeeklyCoach'

export function BalanceCard({ offer, onYes, onNo }: { offer: BalanceOffer; onYes: () => void; onNo: () => void }) {
  return (
    <section className="balance-card" aria-label="Balance a big day">
      <h3>{offer.title}</h3>
      <p>{offer.reason}</p>
      <WhyCard evidence="balance" />
      <div className="balance-actions">
        <button className="primary" onClick={onYes}>
          Yes, balance it
        </button>
        <button className="link" onClick={onNo}>
          No, carry on
        </button>
      </div>
    </section>
  )
}
