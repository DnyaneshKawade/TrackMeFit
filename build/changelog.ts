// The app's version and "What's new" page (spec T-056), both made from
// tasks/LOG.md, so nobody has to keep a second list by hand.
import { escape, page } from './privacyPage'

export interface LogEntry {
  date: string
  title: string
  lines: string[]
}

const HEADING = /^## (\d{4}-\d{2}-\d{2}): (.+)$/

/** The log's entries, newest first, as they appear in the file. */
export function parseLog(md: string): LogEntry[] {
  const entries: LogEntry[] = []
  for (const line of md.split('\n')) {
    const h = HEADING.exec(line)
    if (h) entries.push({ date: h[1], title: h[2].trim(), lines: [] })
    else if (entries.length && line.startsWith('- ')) entries[entries.length - 1].lines.push(line.slice(2))
  }
  return entries
}

/** Version from the newest day in the log and how many changes it has, e.g. 2026.10.25.28. */
export function appVersion(entries: LogEntry[]): string {
  if (!entries.length) return '0.0.0'
  const newest = entries.reduce((a, e) => (e.date > a ? e.date : a), entries[0].date)
  return `${newest.replace(/-/g, '.')}.${entries.filter((e) => e.date === newest).length}`
}

/** Planning notes and checks change nothing people can see, so they stay off the page. */
export function isAppChange(e: LogEntry): boolean {
  if (NOTES.test(cleanTitle(e.title))) return false
  return !e.lines.some((l) => /^no code change/i.test(l))
}

/** Titles of planning work: specs, studies, task lists and budgets. */
const NOTES = /^(new tasks|screen tasks|training tasks|plans? for|specs? for|engineering standards|room in the size budget|admin dashboard plan)|(study|research)\b/i

/** "T-055 screen reader checks (T-1)" → "Screen reader checks". */
export function cleanTitle(title: string): string {
  const t = title
    .replace(/\s*\((?:T-[\w-]+(?:[ ,]+(?:and )?)?)+(?: follow-up)?\)/g, '')
    .replace(/^(?:T-\w+(?: \/ T-\w+)?[:,]?\s+)/, '')
    .trim()
  return t.charAt(0).toUpperCase() + t.slice(1)
}

const day = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** A plain page listing what changed on each day, newest first. */
export function changesPage(entries: LogEntry[]): string {
  const byDate = new Map<string, string[]>()
  for (const e of entries.filter(isAppChange)) byDate.set(e.date, [...(byDate.get(e.date) ?? []), cleanTitle(e.title)])
  const body = [...byDate].sort(([a], [b]) => (a < b ? 1 : -1)).map(([date, titles]) => `<h2>${escape(day(date))}</h2><ul>${titles.map((t) => `<li>${escape(t)}</li>`).join('')}</ul>`).join('\n')
  return page("What's new", `<p class="muted">Version ${escape(appVersion(entries))}.</p>`, body)
}
