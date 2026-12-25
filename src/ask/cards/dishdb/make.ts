// Short form for dish cards (spec T-249). Numbers come from the app's own
// recipes, so a card and the food log always agree.

import type { AskCard, Sure } from '../../types'

/** id, question, ways to ask, answer, step, Hinglish question, Hinglish answer, Hinglish step, related, how sure. */
export type DishRow = [string, string, string[], string[], string, string, string[], string, string[], Sure?]

/** Turns rows into dish cards. A dish that uses a stand-in food is marked early. */
export function dishCards(rows: DishRow[], sources = ['Track Me Fit recipes', 'IFCT 2017', 'USDA SR Legacy'], topic = 'dishes'): AskCard[] {
  return rows.map(([id, q, ask, answer, step, hq, ha, hstep, related, sure]) => ({
    id,
    topic,
    q,
    ask,
    answer,
    step,
    sure: sure ?? 'good',
    sources,
    answerSearched: false,
    related,
    hi: { q: hq, answer: ha, step: hstep },
  }))
}
