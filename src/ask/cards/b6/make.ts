// Short form for batch 6 cards (spec T-243, T-247). One row per card keeps
// large batches easy to read and review.

import type { AskCard, Sure } from '../../types'

/** id, question, other ways to ask, answer, step, Hinglish question, Hinglish answer, Hinglish step, related ids. */
export type Row = [string, string, string[], string[], string | null, string, string[], string | null, string[]]

/** Turns rows into cards that share a topic, sources and how sure we are. */
export function cards(topic: string, sources: string[], sure: Sure, rows: Row[]): AskCard[] {
  return rows.map(([id, q, ask, answer, step, hq, ha, hstep, related]) => ({
    id,
    topic,
    q,
    ask,
    answer,
    ...(step ? { step } : {}),
    sure,
    sources,
    related,
    hi: { q: hq, answer: ha, ...(hstep ? { step: hstep } : {}) },
  }))
}
