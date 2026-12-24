// "Download my report" (spec T-188): stats of food, workouts and progress
// for a period. No raw rows leave the app; "Save as PDF" uses the phone's
// own print, so no extra code is downloaded.

import { useEffect, useState } from 'react'
import { REPORT_PERIODS, reportText, type ReportText } from '../engine/report'
import { useFeature } from '../features'
import { localDate, shiftDate } from '../log/types'
import { dataError, type DataStore } from './data'
import { Skeleton } from '../ui/Skeleton'

function Report({ store }: { store: DataStore }) {
  const [days, setDays] = useState<number | null>(30)
  const [text, setText] = useState<ReportText | null>(null)
  const [error, setError] = useState('')
  const today = localDate()
  useEffect(() => {
    let live = true
    setText(null)
    setError('')
    const from = days === null ? null : shiftDate(today, -(days - 1))
    // The exercise list loads only when needed, to keep the app quick to open.
    Promise.all([store.report(from, today), import('../training/exercises')]).then(
      ([r, { exerciseById }]) => live && setText(reportText(r, days, today, (id) => exerciseById.get(id)?.name ?? 'Your own exercise')),
      (e) => live && setError(dataError(e)),
    )
    return () => {
      live = false
    }
  }, [store, days, today])

  const print = () => {
    document.body.classList.add('print-report')
    const done = () => {
      document.body.classList.remove('print-report')
      window.removeEventListener('afterprint', done)
    }
    window.addEventListener('afterprint', done)
    window.print()
  }

  const period = REPORT_PERIODS.find((p) => p.days === days)!.label
  return (
    <section aria-label="My report" className="my-report">
      <h4>My report</h4>
      <p className="no-print">Your food, workouts and progress, in short.</p>
      <div className="range no-print" role="group" aria-label="Report period">
        {REPORT_PERIODS.map((p) => (
          <button key={p.label} className="chip" aria-pressed={p.days === days} onClick={() => setDays(p.days)}>
            {p.label}
          </button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!text ? (
        !error && <Skeleton cards={1} lines={1} />
      ) : (
        <div className="report-body">
          <p className="muted">Track Me Fit report · {period} to {new Date(today + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
          {(['food', 'workouts', 'progress'] as const).map((part) => (
            <section key={part} aria-label={`Report: ${part}`}>
              <h5>{part === 'food' ? 'Food' : part === 'workouts' ? 'Workouts' : 'Progress'}</h5>
              <ul>
                {text[part].map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          ))}
          <button className="primary no-print" onClick={print}>Save as PDF</button>
          <p className="muted no-print">Your phone opens its print screen. Pick “Save as PDF”.</p>
        </div>
      )}
    </section>
  )
}

/** Hidden while owners have the report switched off (T-187). */
export function MyReport({ store }: { store: DataStore }) {
  return useFeature('download my report') ? <Report store={store} /> : null
}
