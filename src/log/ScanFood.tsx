// Scan a pack's barcode to find it (spec T-018c). The phone's own barcode
// reader is used where the browser has one (Chrome on Android); everyone can
// also type the number printed under the bars. A pack we don't have is looked
// up on Open Food Facts (T-018d).

import { useEffect, useRef, useState } from 'react'
import { cleanBarcode } from '../food/barcode'
import type { FoodFinder } from '../food/finder'
import type { Food } from '../food/types'

interface Detector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>
}
type DetectorClass = new (options: { formats: string[] }) => Detector

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e']

/** The browser's barcode reader, when it has one. */
const detectorClass = (): DetectorClass | null => (globalThis as { BarcodeDetector?: DetectorClass }).BarcodeDetector ?? null

export function ScanFood({
  finder,
  onFound,
  onAddNew,
  onBack,
}: {
  finder: FoodFinder | null
  onFound: (food: Food) => void
  /** Nobody added this pack yet: add it, saving the barcode. */
  onAddNew: (barcode: string) => void
  onBack: () => void
}) {
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [missing, setMissing] = useState<string | null>(null)
  const [busy, setBusy] = useState<false | 'ours' | 'off'>(false)
  const canScan = detectorClass() !== null && !!navigator.mediaDevices?.getUserMedia
  const [camera, setCamera] = useState<'off' | 'on' | 'blocked'>('off')
  const video = useRef<HTMLVideoElement>(null)

  const look = async (code: string) => {
    if (!finder) return
    setBusy('ours')
    setError(null)
    setMissing(null)
    let food: Food | null
    try {
      food = await finder.byBarcode(code)
    } catch {
      setBusy(false)
      return setError('Couldn’t look it up. Check your connection and try again.')
    }
    if (!food && finder.lookupPack) {
      setBusy('off')
      // Not found or not reachable: either way the person can add it.
      food = await finder.lookupPack(code).catch(() => null)
    }
    setBusy(false)
    if (food) onFound(food)
    else setMissing(code)
  }

  // While the camera is on, read a frame about 4 times a second.
  useEffect(() => {
    const Detector = detectorClass()
    if (camera !== 'on' || !Detector) return
    let stream: MediaStream | null = null
    let timer = 0
    let live = true
    const reader = new Detector({ formats: FORMATS })
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(
      (s) => {
        stream = s
        if (!live || !video.current) return s.getTracks().forEach((t) => t.stop())
        video.current.srcObject = s
        void video.current.play()
        const tick = async () => {
          if (!live || !video.current) return
          const codes = await reader.detect(video.current).catch(() => [])
          const code = codes.map((c) => cleanBarcode(c.rawValue)).find((c) => c)
          if (code) {
            setCamera('off')
            return void look(code)
          }
          timer = window.setTimeout(tick, 250)
        }
        void tick()
      },
      () => live && setCamera('blocked'),
    )
    return () => {
      live = false
      window.clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
    // look only changes with the finder; restarting the camera for it isn't needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const code = cleanBarcode(typed)
    if (!code) return setError('Type all the numbers under the bars, usually 13.')
    void look(code)
  }

  return (
    <div className="scan">
      <button type="button" className="link" onClick={onBack}>← Back to search</button>
      <h3>Scan a pack</h3>
      {canScan ? (
        camera === 'on' ? (
          <>
            <video ref={video} className="scan-video" muted playsInline aria-label="Camera" />
            <button className="secondary" onClick={() => setCamera('off')}>Stop camera</button>
          </>
        ) : (
          <button className="primary" onClick={() => { setMissing(null); setCamera('on') }}>Open camera</button>
        )
      ) : (
        <p className="muted">This phone can’t scan here. Type the number under the bars instead.</p>
      )}
      {camera === 'blocked' && <p className="error" role="alert">The camera is blocked. Allow it in your browser, or type the number.</p>}
      <form className="scan-type" onSubmit={submit}>
        <label className="field">
          <span>Barcode number</span>
          <input inputMode="numeric" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="e.g. 8901063010321" />
        </label>
        <button type="submit" disabled={!!busy || !finder}>Find</button>
      </form>
      {busy === 'off' && <p className="muted" role="status">Looking for it on Open Food Facts…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {missing && (
        <div className="not-found" role="status">
          <p className="muted">We don’t have this pack yet.</p>
          <button className="link" onClick={() => onAddNew(missing)}>Add it as a new food</button>
        </div>
      )}
    </div>
  )
}
