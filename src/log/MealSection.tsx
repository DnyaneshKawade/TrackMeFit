// One meal on the Food tab and the food logged in it. Shared by the plain
// day and the day with a meal plan (T-063), which adds planned items.

import { Children, useState, type ReactNode } from 'react'
import { TabIcon } from '../TabIcon'
import { CountUp } from '../ui/CountUp'
import { amountLabel, MAX_GRAMS, MEAL_NAMES, MEALS, totals, type LogEntry, type Meal } from './types'

/** The day before's food for a meal, to add again in one tap (T-160). */
export interface SameOffer {
  label: string
  foods: LogEntry[]
  onCopy: () => Promise<void>
}

export function MealSection({
  meal,
  entries,
  tick,
  onAdd,
  same,
  children,
}: {
  meal: Meal
  entries: LogEntry[]
  tick?: ReactNode
  onAdd: () => void
  same?: SameOffer
  children: ReactNode
}) {
  return (
    <section className="meal" aria-label={MEAL_NAMES[meal]}>
      <header>
        <h3 className="tick">
          {tick}
          <span className="meal-icon"><TabIcon name={meal} /></span>
          {MEAL_NAMES[meal]}
        </h3>
        <span className="meal-kcal"><CountUp value={totals(entries).kcal} /> calories</span>
        <button className="meal-add" aria-label={`Add food to ${MEAL_NAMES[meal]}`} onClick={onAdd}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      </header>
      {entries.length === 0 && !hasRows(children) ? <p className="muted">Not added yet</p> : <ul>{children}</ul>}
      {same && entries.length === 0 && <SameAgain meal={meal} offer={same} />}
    </section>
  )
}

/** A button that stays off while its copy is saving, so one tap adds once. */
export function BusyButton({ label, onClick, children }: { label?: string; onClick: () => Promise<void>; children: ReactNode }) {
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    try {
      await onClick()
    } finally {
      setBusy(false)
    }
  }
  return (
    <button className="secondary" disabled={busy} aria-label={label} onClick={() => void run()}>
      {children}
    </button>
  )
}

function SameAgain({ meal, offer }: { meal: Meal; offer: SameOffer }) {
  const n = offer.foods.length
  return (
    <p className="same-again">
      <BusyButton label={`${offer.label} for ${MEAL_NAMES[meal]}`} onClick={offer.onCopy}>
        {offer.label}
      </BusyButton>
      <span className="muted">
        {n} {n === 1 ? 'food' : 'foods'} · {totals(offer.foods).kcal} calories
      </span>
    </p>
  )
}

/** Planned rows count as content even before anything is logged. */
const hasRows = (children: ReactNode) => Children.toArray(children).length > 0

/** What a logged entry shows: amount, calories and macros. */
export function EntryInfo({ entry: e, pending }: { entry: LogEntry; pending: boolean }) {
  return (
    <div>
      <span>{e.foodName}</span>
      <span className="muted">
        {amountLabel(e)} · {e.kcal} calories · P {e.proteinG} · C {e.carbG} · F {e.fatG}
      </span>
      {pending && <span className="muted">Waiting for internet</span>}
    </div>
  )
}

/** Changes to a logged food (T-134): a new amount, or a copy in another meal. */
export interface EntryActions {
  onAmount: (grams: number) => Promise<void>
  onCopy: (meal: Meal) => Promise<void>
}

/** What a food row can do: the pen changes the amount, the copy icon puts it
 * in another meal of the same day, the bin removes it (DK, 25 Oct 2026). */
export interface RowTools {
  name: string
  meal: Meal
  /** The amount for the pen; null hides it (a quick add has none). */
  grams: number | null
  onAmount?: (grams: number) => Promise<void>
  onCopy?: (meal: Meal) => Promise<void>
  onRemove?: () => void
}

const ICONS = {
  pen: <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />,
  copy: <path d="M9 9h10v10H9zM5 15V5h10" />,
  bin: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3" />,
}

function IconButton({ icon, label, expanded, onClick }: { icon: keyof typeof ICONS; label: string; expanded?: boolean; onClick: () => void }) {
  return (
    <button className="icon" aria-label={label} aria-expanded={expanded} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[icon]}</svg>
    </button>
  )
}

/** One food in a meal: an optional tick box, what it is, and the three icons. */
export function FoodRow({ className, tick, info, tools, children }: { className: string; tick?: ReactNode; info: ReactNode; tools: RowTools; children?: ReactNode }) {
  const [open, setOpen] = useState<'edit' | 'copy' | null>(null)
  const toggle = (what: 'edit' | 'copy') => setOpen(open === what ? null : what)
  return (
    <li className={open ? `${className} open` : className}>
      {tick}
      {info}
      <span className="entry-buttons">
        {tools.onAmount && tools.grams !== null && <IconButton icon="pen" label={`Change ${tools.name}`} expanded={open === 'edit'} onClick={() => toggle('edit')} />}
        {tools.onCopy && <IconButton icon="copy" label={`Copy ${tools.name}`} expanded={open === 'copy'} onClick={() => toggle('copy')} />}
        {tools.onRemove && <IconButton icon="bin" label={`Remove ${tools.name}`} onClick={tools.onRemove} />}
      </span>
      {children}
      {open && <RowEdit tools={tools} copy={open === 'copy'} onDone={() => setOpen(null)} />}
    </li>
  )
}

/** A logged food on a day without a plan, or added by hand on a plan day
 * (extra: shown like a plan food, with its name in italics). */
export function EntryRow({ entry, pending, onRemove, actions, tick, extra = false }: { entry: LogEntry; pending: boolean; onRemove: () => void; actions?: EntryActions; tick?: ReactNode; extra?: boolean }) {
  return (
    <FoodRow
      className={extra ? 'entry planned ticked extra' : 'entry'}
      tick={tick}
      info={<EntryInfo entry={entry} pending={pending} />}
      tools={{ name: entry.foodName, meal: entry.meal, grams: entry.grams, onAmount: actions?.onAmount, onCopy: actions?.onCopy, onRemove }}
    />
  )
}

function RowEdit({ tools, copy, onDone }: { tools: RowTools; copy: boolean; onDone: () => void }) {
  const [typed, setTyped] = useState(tools.grams === null ? '' : String(tools.grams))
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const g = Number(typed.replace(',', '.'))
  const ok = g > 0 && g <= MAX_GRAMS && Math.round(g) !== tools.grams
  const run = async (work: () => Promise<void>, done: string | null) => {
    setBusy(true)
    try {
      await work()
      if (done) setNote(done)
      else onDone()
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="entry-edit" role="group" aria-label={copy ? `Copy ${tools.name}` : `Change ${tools.name}`}>
      {!copy && tools.onAmount && (
        <form
          className="set-row"
          onSubmit={(e) => {
            e.preventDefault()
            if (ok) void run(() => tools.onAmount!(Math.round(g)), null)
          }}
        >
          <label>
            Amount (g) <input className="grams" inputMode="decimal" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </label>
          <button className="primary" disabled={!ok || busy}>
            Save
          </button>
        </form>
      )}
      {copy && tools.onCopy && (
        <div className="copy-to">
          <span className="muted">Copy to</span>
          {MEALS.filter((m) => m !== tools.meal).map((m) => (
            <button key={m} className="secondary" disabled={busy} aria-label={`Copy to ${MEAL_NAMES[m]}`} onClick={() => void run(() => tools.onCopy!(m), `Copied to ${MEAL_NAMES[m]}.`)}>
              {MEAL_NAMES[m]}
            </button>
          ))}
        </div>
      )}
      {note && <p className="muted" role="status">{note}</p>}
    </div>
  )
}
