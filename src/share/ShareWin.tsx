// "Share" button for a win (spec T-225). Hidden while owners switch sharing off.

import { useState } from 'react'
import { useFeature } from '../features'
import { drawWinCard, sharePicture, shareText, type WinCard } from './winCard'

export function ShareWin({ card }: { card: WinCard }) {
  const on = useFeature('share a workout')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (!on) return null
  const share = async () => {
    setBusy(true)
    setNote(null)
    try {
      const result = await sharePicture(await drawWinCard(card), shareText(card))
      if (result === 'saved') setNote('Picture saved. Share it from your photos.')
    } catch {
      setNote('Couldn’t make the picture. Try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <span className="share-win">
      <button className="secondary" disabled={busy} aria-label={`Share “${card.title}” as a picture`} onClick={() => void share()}>
        Share
      </button>
      {note && <small className="muted" role="status">{note}</small>}
    </span>
  )
}
