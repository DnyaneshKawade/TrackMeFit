// A new client's starting plan on one screen (spec T-295). The app reads
// the client's sign-up answers and proposes targets and a workout plan.
// The coach reads it and taps Start, or changes anything first.

import { useEffect, useState } from 'react'
import { startKit, missingAnswers, type StartKit as Kit } from '../engine/startKit'
import type { ProfileStore } from '../profile/types'
import { describeTarget, type TargetValues } from '../targets/types'
import type { Plan } from '../training/types'

export function StartKit({
  profile,
  weightKg,
  first,
  today,
  healthShared,
  onStart,
}: {
  profile: ProfileStore
  weightKg: number | null
  first: string
  today: string
  healthShared: boolean
  onStart: (targets: TargetValues | null, plan: Plan | null) => Promise<void>
}) {
  const [kit, setKit] = useState<Kit | null | undefined>(undefined)
  const [missing, setMissing] = useState<string[]>([])
  const [doctorOk, setDoctorOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    profile.get().then(
      (p) => {
        setMissing(weightKg ? missingAnswers(p) : ['weight', ...missingAnswers(p)])
        setKit(startKit(p, weightKg, today))
      },
      () => setKit(null),
    )
  }, [profile, weightKg, today])

  if (kit === undefined) return null
  if (!kit) {
    return (
      <section aria-label="Starting plan" className="tile tile-amber start-kit">
        <h3>Starting plan</h3>
        <p className="muted">
          {missing.length ? `${first} hasn’t given their ${missing.join(', ')} yet.` : `Couldn’t read ${first}’s answers.`} Set targets and a plan below.
        </p>
      </section>
    )
  }

  const needsOk = kit.doctorFirst.length > 0
  const start = async () => {
    setBusy(true)
    setError('')
    try {
      await onStart(kit.targets, kit.plan)
    } catch {
      setError('Couldn’t start the plan. Check your connection.')
      setBusy(false)
    }
  }

  return (
    <section aria-label="Starting plan" className="tile tile-amber start-kit">
      <h3>Starting plan for {first}</h3>
      <p className="muted">Made from {first}’s sign-up answers. Check it, then start.</p>
      <h4>Food targets</h4>
      {kit.targets ? (
        <>
          <p className="kit-line">{describeTarget(kit.targets)}</p>
          <ul className="kit-why">
            {kit.targetReasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </>
      ) : (
        <p className="muted">No calorie targets for now. Set them with {first}’s doctor.</p>
      )}
      <h4>Workout plan</h4>
      {kit.plan ? (
        <>
          <p className="kit-line">
            {kit.plan.name}: {kit.plan.days.length} days a week
          </p>
          <ul className="kit-why">
            {kit.planReasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </>
      ) : (
        <p className="muted">No workout plan fits yet.</p>
      )}
      {healthShared && kit.health.length > 0 && (
        <>
          <h4>Health</h4>
          <ul className="kit-why">
            {kit.health.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </>
      )}
      {!healthShared && <p className="muted">{first} keeps health answers private. Ask about health before starting.</p>}
      {needsOk && (
        <label className="kit-ok">
          <input type="checkbox" checked={doctorOk} onChange={(e) => setDoctorOk(e.target.checked)} />
          {first} has a doctor’s OK for exercise and diet, given {kit.doctorFirst.join(', ')}.
        </label>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy || (needsOk && !doctorOk) || (!kit.targets && !kit.plan)} onClick={start}>
        Start this plan
      </button>
    </section>
  )
}
