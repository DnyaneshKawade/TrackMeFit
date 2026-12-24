// Groups questions the Ask box had no answer for (spec T-245). Pure.

import { words } from '../engine/ask'

export interface AskMissRow {
  id: number
  question: string
  /** The day it was asked, as yyyy-mm-dd. */
  askedOn: string
}

export interface MissGroup {
  key: string
  /** The newest way it was asked. */
  question: string
  count: number
  lastAsked: string
  ids: number[]
}

/** Same match words, same group. Most asked first, then newest. */
export function groupMisses(rows: AskMissRow[]): MissGroup[] {
  const groups = new Map<string, MissGroup>()
  const newest = new Map<string, number>()
  for (const r of rows) {
    const key = [...new Set(words(r.question))].sort().join(' ') || r.question.trim().toLowerCase()
    const g = groups.get(key)
    if (!g) {
      groups.set(key, { key, question: r.question, count: 1, lastAsked: r.askedOn, ids: [r.id] })
      newest.set(key, r.id)
      continue
    }
    g.count++
    g.ids.push(r.id)
    if (r.askedOn > g.lastAsked || (r.askedOn === g.lastAsked && r.id > newest.get(key)!)) {
      g.lastAsked = r.askedOn
      g.question = r.question
      newest.set(key, r.id)
    }
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || b.lastAsked.localeCompare(a.lastAsked))
}
