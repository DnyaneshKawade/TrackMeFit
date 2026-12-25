import { useEffect, useState } from 'react'
import { checkPay, payState, rupees, upiLink, type Payment, type PaySettings } from '../engine/coachPay'
import { localDate } from '../log/types'
import type { CoachStore } from './store'

/** The coach's UPI ID and monthly fee (T-142). Money goes straight to them. */
export function PaySettingsForm({ store }: { store: CoachStore }) {
  const [loaded, setLoaded] = useState(false)
  const [upi, setUpi] = useState('')
  const [fee, setFee] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    store.paySettings?.().then(
      (s) => {
        if (s) {
          setUpi(s.upiId)
          setFee(String(s.monthlyFee))
        }
        setLoaded(true)
      },
      () => setLoaded(true),
    )
  }, [store])

  if (!store.paySettings || !store.savePaySettings || !loaded) return null

  const save = async () => {
    const amount = Number(fee)
    const problem = checkPay(upi, amount)
    if (problem) return setMsg({ ok: false, text: problem })
    try {
      await store.savePaySettings!({ upiId: upi.trim(), monthlyFee: amount })
      setMsg({ ok: true, text: 'Saved. Clients can now pay you by UPI.' })
    } catch {
      setMsg({ ok: false, text: 'Couldn’t save. Check your connection.' })
    }
  }

  return (
    <section className="pay-settings" aria-label="Payments">
      <h3>Payments</h3>
      <p className="muted">Clients pay you by UPI. The money goes straight to you. Track Me Fit takes nothing.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <label className="field">
          <span>Your UPI ID</span>
          <input value={upi} placeholder="name@bank" autoComplete="off" onChange={(e) => setUpi(e.target.value)} />
        </label>
        <label className="field">
          <span>Fee for 30 days, in ₹</span>
          <input inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value.replace(/\D/g, ''))} />
        </label>
        <button className="primary">Save</button>
      </form>
      {msg && (
        <p className={msg.ok ? 'muted' : 'error'} role={msg.ok ? 'status' : 'alert'}>
          {msg.text}
        </p>
      )}
    </section>
  )
}

function PaymentList({ list, onConfirm }: { list: Payment[]; onConfirm?: (p: Payment) => void }) {
  if (list.length === 0) return null
  return (
    <ul className="pay-list">
      {list.slice(0, 4).map((p) => (
        <li key={p.id}>
          <span>
            {rupees(p.amount)} on {new Date(`${p.paidOn}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })}
          </span>
          {p.status === 'confirmed' ? (
            <small>Got it ✓</small>
          ) : onConfirm ? (
            <button className="primary small" onClick={() => onConfirm(p)}>
              Got it
            </button>
          ) : (
            <small>Coach to check</small>
          )}
        </li>
      ))}
    </ul>
  )
}

/** On a client's page: paid or due, confirm a UPI payment, or record cash. */
export function ClientPayments({ store, linkId, today = localDate() }: { store: CoachStore; linkId: string; today?: string }) {
  const [list, setList] = useState<Payment[] | null>(null)
  const [fee, setFee] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    store.payments?.(linkId).then(setList, () => setList([]))
    store.paySettings?.().then((s) => setFee(s?.monthlyFee ?? null), () => setFee(null))
  }, [store, linkId])

  if (!store.payments || !store.confirmPayment || !store.addPayment || !list) return null
  const state = payState(list, today)

  const confirm = async (p: Payment) => {
    try {
      await store.confirmPayment!(p.id)
      setList(list.map((x) => (x.id === p.id ? { ...x, status: 'confirmed' } : x)))
    } catch {
      setError('Couldn’t save. Check your connection.')
    }
  }
  const cash = async () => {
    if (!fee) return setError('Add your fee under Payments on the Clients tab first.')
    try {
      const p = await store.addPayment!(linkId, fee, today, true)
      setList([p, ...list])
    } catch {
      setError('Couldn’t save. Check your connection.')
    }
  }

  return (
    <section className={`client-pay ${state.due ? 'watch' : 'good'}`} aria-label="Payment">
      <h3>Payment</h3>
      <p>{state.text}</p>
      <PaymentList list={list} onConfirm={(p) => void confirm(p)} />
      <button className="link" onClick={() => void cash()}>
        Got paid in cash
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

/** For the client: pay the coach by UPI, then tap "I paid". */
export function PayCoach({ store, linkId, coachId, coachName, today = localDate() }: { store: CoachStore; linkId: string; coachId: string; coachName: string; today?: string }) {
  const [settings, setSettings] = useState<PaySettings | null | undefined>(undefined)
  const [list, setList] = useState<Payment[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    store.coachPaySettings?.(coachId).then(setSettings, () => setSettings(null))
    store.payments?.(linkId).then(setList, () => setList([]))
  }, [store, linkId, coachId])

  if (!store.coachPaySettings || !store.addPayment || !settings) return null
  const state = payState(list, today)
  const first = coachName.split(' ')[0]

  const claim = async () => {
    setError(null)
    try {
      const p = await store.addPayment!(linkId, settings.monthlyFee, today, false)
      setList([p, ...list])
    } catch {
      setError('Couldn’t save. Check your connection.')
    }
  }
  const claimedToday = list.some((p) => p.paidOn === today)

  return (
    <section className={`client-pay ${state.due ? 'watch' : 'good'}`} aria-label="Pay your coach">
      <h3>Pay {first}</h3>
      <p>
        {rupees(settings.monthlyFee)} for 30 days. {state.text}
      </p>
      <div className="actions">
        <a className="primary" href={upiLink(settings, coachName)}>
          Pay {rupees(settings.monthlyFee)} by UPI
        </a>
        {!claimedToday && (
          <button className="link" onClick={() => void claim()}>
            I paid
          </button>
        )}
      </div>
      <small className="muted">The money goes straight to {first}. Track Me Fit takes nothing.</small>
      <PaymentList list={list} />
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
