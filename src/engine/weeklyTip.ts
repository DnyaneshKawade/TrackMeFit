// "Did you know?" (spec T-265): one short fact a week from the Ask cards.
// A new card each week keeps it fresh, a small surprise people look for
// (variable reward, Eyal 2014), and it teaches one idea at a time. Cards
// that send people to a doctor, or speak to one health group, are left out.
// Pure, no I/O.

import type { AskCard } from '../ask/types'

/** Topics too personal to show to everyone unasked. */
const SKIP_TOPICS: ReadonlySet<string> = new Set(['conditions', 'women', 'ages', 'safety', 'dishes', 'burn', 'swaps'])

/** Topics that fit each goal, shown first. */
const GOAL_TOPICS: Record<string, string[]> = {
  lose: ['loss', 'protein', 'indian', 'habits', 'sleep', 'myths'],
  gain: ['gain', 'protein', 'train', 'indian', 'sleep'],
  maintain: ['habits', 'train', 'indian', 'sleep', 'myths'],
  recomp: ['protein', 'train', 'loss', 'sleep', 'habits'],
}

export interface Tip {
  id: string
  q: string
  /** The answer's first paragraph. */
  fact: string
}

/** The card fields a tip needs. The app loads only these (T-244). */
export type TipSource = Pick<AskCard, 'id' | 'topic' | 'q' | 'answer' | 'doctor'>

/** Cards that can be a weekly tip, in a fixed order. */
export const tipCards = <C extends TipSource>(cards: C[]): C[] => cards.filter((c) => !c.doctor && !SKIP_TOPICS.has(c.topic))

/** A whole number from a string, so each week and person gets a steady pick. */
function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** This week's tip: one not seen before, from the goal's topics when
 * there are any left. The same all week. Null when every card was seen. */
export function weeklyTip(cards: TipSource[], monday: string, seen: ReadonlySet<string>, goal: string | null, seed = ''): Tip | null {
  const fresh = tipCards(cards).filter((c) => !seen.has(c.id))
  if (!fresh.length) return null
  const fits = goal ? fresh.filter((c) => GOAL_TOPICS[goal]?.includes(c.topic)) : []
  const pool = fits.length ? fits : fresh
  const card = pool[hash(monday + seed) % pool.length]
  return { id: card.id, q: card.q, fact: card.answer[0] }
}
