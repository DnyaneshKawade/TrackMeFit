// Turn two-step sign-in on or off on the Account page (spec T-102).

import { useEffect, useState } from 'react'
import { CodeForm, type TwoStepProps } from '../auth/SecondStep'
import { friendlyAuthError, type NewCodeApp } from '../auth/types'

/** Turn two-step sign-in on or off on the Account page. */
export function TwoStepSection({ twoStep }: { twoStep: TwoStepProps }) {
  const [on, setOn] = useState<boolean | null>(null)
  const [codeApp, setCodeApp] = useState<NewCodeApp | null>(null)
  const [turningOff, setTurningOff] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    twoStep.state().then(
      (s) => setOn(s !== 'off'),
      () => setOn(null),
    )
  }, [twoStep])
  if (on === null) return null
  return (
    <section className="two-step" aria-label="Two-step sign-in">
      <h4>Two-step sign-in: {on ? 'On' : 'Off'}</h4>
      {note && <p role="status">{note}</p>}
      {!on && !codeApp && (
        <>
          <p className="muted">You type a code from a phone app when you sign in. Then a stolen password alone can't open your account.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <button
            className="link"
            onClick={async () => {
              setError('')
              setNote('')
              try {
                setCodeApp(await twoStep.setUp())
              } catch (e) {
                setError(friendlyAuthError(e))
              }
            }}
          >
            Turn on two-step sign-in
          </button>
        </>
      )}
      {!on && codeApp && (
        <>
          <p>First, get a code app on your phone, like Google Authenticator.</p>
          <p>Scan this picture with your code app.</p>
          <img className="qr" src={codeApp.qr} alt="Picture to scan with your code app" width={180} height={180} />
          <p className="muted">
            Can't scan? Type this key: <code>{codeApp.secret}</code>
          </p>
          <p>Then type the code the app shows.</p>
          <CodeForm
            button="Turn on"
            onCode={async (c) => {
              await twoStep.verify(c, codeApp.factorId)
              setCodeApp(null)
              setOn(true)
              setNote('Two-step sign-in is on. Keep your code app safe.')
            }}
            onCancel={() => setCodeApp(null)}
          />
        </>
      )}
      {on && !turningOff && (
        <button className="link" onClick={() => (setTurningOff(true), setNote(''))}>Turn off</button>
      )}
      {on && turningOff && (
        <>
          <p>Type a code from your code app to turn it off.</p>
          <CodeForm
            button="Turn off"
            onCode={async (c) => {
              await twoStep.turnOff(c)
              setTurningOff(false)
              setOn(false)
              setNote('Two-step sign-in is off.')
            }}
            onCancel={() => setTurningOff(false)}
          />
        </>
      )}
    </section>
  )
}
