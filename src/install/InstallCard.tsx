// The "Add to home screen" card on Today (spec T-226).

import { useEffect, useState } from 'react'
import { firstUse, hiddenOn, hideInstall, installCard, isStandalone, noteFirstUse, runInstall, useInstallEvent } from './install'

export function InstallCard({ today }: { today: string }) {
  const event = useInstallEvent()
  const [hidden, setHidden] = useState(false)
  useEffect(() => noteFirstUse(today), [today])
  const { show } = installCard({ canPrompt: !!event, standalone: isStandalone(), firstUse: firstUse(), hiddenOn: hiddenOn(), today })
  if (!show || hidden) return null
  return (
    <section className="info install-card" aria-label="Add to home screen">
      <p>
        <strong>Add Track Me Fit to your home screen.</strong> It opens in one tap, like any app.
      </p>
      <button className="primary" onClick={() => void runInstall()}>
        Add to home screen
      </button>{' '}
      <button
        className="link"
        onClick={() => {
          hideInstall(today)
          setHidden(true)
        }}
      >
        Not now
      </button>
    </section>
  )
}
