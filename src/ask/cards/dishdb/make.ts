// Short form for dish cards (spec T-249). Numbers come from the app's own
// recipes, so a card and the food log always agree.

import type { AskCard, Sure } from '../../types'

/** id, question, ways to ask, answer, step, Hinglish question, Hinglish answer, Hinglish step, related, how sure. */
export type DishRow = [string, string, string[], string[], null, string, string[], null, string[], Sure?]

/** Turns rows into dish cards. A dish that uses a stand-in food is marked early. */
export function dishCards(rows: DishRow[]): AskCard[] {
  return rows.map(([id, q, ask, answer, , hq, ha, , related, sure]) => ({
    id,
    topic: 'dishes',
    q,
    ask,
    answer,
    sure: sure ?? 'good',
    sources: ['Track Me Fit recipes', 'IFCT 2017', 'USDA SR Legacy'],
    related,
    hi: { q: hq, answer: ha },
  }))
}
