// Coach payments by UPI (spec T-142). Pure, no I/O. Money goes from the
// client's UPI app straight to the coach; the app only keeps a record.

export interface PaySettings {
  upiId: string
  monthlyFee: number
}

export interface Payment {
  id: string
  amount: number
  paidOn: string
  status: 'claimed' | 'confirmed'
}

const UPI_ID = /^[A-Za-z0-9._-]{2,100}@[A-Za-z]{2,64}$/

/** A problem with the coach's settings, or null when they are fine. */
export function checkPay(upiId: string, fee: number): string | null {
  if (!UPI_ID.test(upiId.trim())) return 'Check your UPI ID. It looks like name@bank.'
  if (!Number.isInteger(fee) || fee < 1 || fee > 100000) return 'Enter a fee from ₹1 to ₹1,00,000.'
  return null
}

/** The link that opens the client's UPI app with the coach and amount filled in. */
export function upiLink(s: PaySettings, coachName: string, amount = s.monthlyFee): string {
  const q = new URLSearchParams({ pa: s.upiId.trim(), pn: coachName, am: String(amount), cu: 'INR', tn: 'Coaching fee' })
  return `upi://pay?${q.toString()}`
}

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`

const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

const nice = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

export interface PayState {
  due: boolean
  text: string
}

/** Paid or due, with the reason. A fee covers 30 days from when it was paid. */
export function payState(payments: Payment[], today: string): PayState {
  const last = [...payments].sort((a, b) => b.paidOn.localeCompare(a.paidOn))[0]
  if (!last) return { due: true, text: 'No payment yet.' }
  const next = addDays(last.paidOn, 30)
  const wait = last.status === 'claimed' ? ' Waiting for the coach to check.' : ''
  if (next <= today) return { due: true, text: `Last paid ${nice(last.paidOn)}. Due since ${nice(next)}.${wait}` }
  return { due: false, text: `Paid ${nice(last.paidOn)}. Next due ${nice(next)}.${wait}` }
}
