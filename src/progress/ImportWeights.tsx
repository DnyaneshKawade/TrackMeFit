// Bring in weights from another app's table (spec T-045b). Days that
// already have a weigh-in keep it.

import { useState } from 'react'
import { readText } from '../ui/readText'
import { parseWeights, type WeightImport } from './importWeights'
import type { ProgressStore, WeighIn } from './types'
import { useFeature } from '../features'

const shortDate = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

function ImportWeightsShown({ store, have, today, onDone }: { store: ProgressStore; have: WeighIn[]; today: string; onDone: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [found, setFound] = useState<WeightImport | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const taken = new Set(have.map((w) => w.date))
  const fresh = found ? found.weights.filter((w) => !taken.has(w.date)) : []

  const read = async (file: File | undefined) => {
    setFound(null)
    setError(null)
    setDone(null)
    if (!file) return
    if (file.size > 5_000_000) return setError('This file is too big. Pick a file under 5 MB.')
    const result = parseWeights(await readText(file), today)
    if (result.problem) return setError(result.problem)
    setFound(result)
  }

  const save = async () => {
    setBusy(true)
    try {
      if (store.saveWeighIns) await store.saveWeighIns(fresh)
      else for (const w of fresh) await store.saveWeighIn(w.date, w.kg)
      setDone(`Brought in ${fresh.length === 1 ? '1 weight' : `${fresh.length} weights`}.`)
      setFound(null)
      setOpen(false)
      await onDone()
    } catch {
      setError('Couldn’t save. Check your connection and try again.')
    }
    setBusy(false)
  }

  if (!open)
    return (
      <p>
        <button className="link" onClick={() => setOpen(true)}>Bring in weights from another app</button>
        {done && <span role="status"> {done}</span>}
      </p>
    )
  return (
    <section aria-label="Bring in weights" className="import-weights">
      <h3>Bring in weights</h3>
      <p className="muted">Export your weights from the other app as a table (CSV). It needs a date column and a weight column.</p>
      <label className="field">
        <span>Table file</span>
        <input type="file" accept=".csv,.txt,text/csv" onChange={(e) => void read(e.target.files?.[0])} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      {found && (
        <div role="status">
          {fresh.length ? (
            <p>
              {`Found ${fresh.length === 1 ? '1 new weight' : `${fresh.length} new weights`}, from ${shortDate(fresh[0].date)} to ${shortDate(fresh[fresh.length - 1].date)}.`}
            </p>
          ) : (
            <p>You already have a weight on each of these days.</p>
          )}
          {found.weights.length > fresh.length && <p className="muted">Days you already have stay as they are.</p>}
          {found.skipped > 0 && <p className="muted">{found.skipped === 1 ? '1 row was' : `${found.skipped} rows were`} left out: no date, or a weight outside 20 to 350 kg.</p>}
        </div>
      )}
      {fresh.length > 0 && (
        <button className="primary" disabled={busy} onClick={() => void save()}>Bring them in</button>
      )}
      <button className="link" onClick={() => (setOpen(false), setFound(null), setError(null))}>Close</button>
    </section>
  )
}

/** Hidden while owners have "bring in weights" switched off (T-187). */
export function ImportWeights(props: Parameters<typeof ImportWeightsShown>[0]) {
  return useFeature('bring in weights') ? <ImportWeightsShown {...props} /> : null
}
