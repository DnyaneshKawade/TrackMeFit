// Optional two-step sign-in with a code app (spec T-102): the code screen
// after signing in. The switch is on the Account page (account/TwoStep.tsx).
// Once it is on, the database also needs the code for every read and write.

import { useEffect, useState, type ReactNode } from 'react'
import { friendlyAuthError, type AuthService, type NewCodeApp, type SecondStepState } from './types'
import { CONTACT_EMAIL } from '../legal/privacy'

export function CodeForm({ onCode, button, onCancel }: { onCode: (code: string) => Promise<void>; button: string; onCancel?: () => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <form
      aria-label={button}
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError('')
        try {
          await onCode(code)
        } catch (err) {
          setError(friendlyAuthError(err))
          setBusy(false)
        }
      }}
    >
      <label>
        6-digit code
        <input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <span className="actions">
        <button className="primary" disabled={busy || code.replace(/\D/g, '').length !== 6}>{button}</button>
        {onCancel && (
          <button type="button" className="link" disabled={busy} onClick={onCancel}>Cancel</button>
        )}
      </span>
    </form>
  )
}

/** Shows the code screen instead of the app while this sign-in needs a code.
 * The app opens fresh after the code, so it loads with the code's rights. */
export function SecondStepGate({ auth, children }: { auth: AuthService | null; children: ReactNode }) {
  const [state, setState] = useState<'checking' | 'needs code' | 'ok'>(auth?.secondStep ? 'checking' : 'ok')
  useEffect(() => {
    if (!auth?.secondStep) return
    const check = () =>
      auth.secondStep!().then(
        (s) => setState(s === 'needs code' ? 'needs code' : 'ok'),
        () => setState('ok'),
      )
    void check()
    return auth.onChange(() => void check())
  }, [auth])
  if (state === 'checking') return <main className="auth">Loading…</main>
  if (state === 'needs code')
    return (
      <main className="auth">
        <section aria-label="Two-step sign-in">
          <h1>Enter your code</h1>
          <p>Open your code app and type the 6-digit code.</p>
          <CodeForm button="Continue" onCode={async (c) => { await auth!.verifySecondStep!(c); setState('ok') }} />
          <p className="muted">Lost your phone? Write to {CONTACT_EMAIL} for help.</p>
          <button className="link" onClick={() => void auth!.signOut()}>Sign out</button>
        </section>
      </main>
    )
  return <>{children}</>
}

export interface TwoStepProps {
  state(): Promise<SecondStepState>
  setUp(): Promise<NewCodeApp>
  verify(code: string, factorId?: string): Promise<void>
  turnOff(code: string): Promise<void>
}
