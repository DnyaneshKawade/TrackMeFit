import { describe, expect, it } from 'vitest'
import type { AskCard } from '../ask/types'
import { ASK_CARDS } from '../ask/cards'
import { tipCards, weeklyTip } from './weeklyTip'

const card = (id: string, topic: string, extra: Partial<AskCard> = {}): AskCard => ({ id, topic, q: `${id}?`, ask: [], answer: [`${id} fact.`, 'More.'], sure: 'good', sources: ['x'], ...extra })
const cards = [card('a', 'loss'), card('b', 'train'), card('c', 'protein'), card('d', 'conditions'), card('e', 'habits', { doctor: true })]

describe('weekly "Did you know?" tip (T-265)', () => {
  it('1. leaves out doctor cards and personal health topics', () => {
    expect(tipCards(cards).map((c) => c.id)).toEqual(['a', 'b', 'c'])
    expect(tipCards(ASK_CARDS).length).toBeGreaterThan(20)
  })
  it('2. the same week gives the same tip, with the first paragraph as the fact', () => {
    const t = weeklyTip(cards, '2026-12-21', new Set(), null, 'me')!
    expect(weeklyTip(cards, '2026-12-21', new Set(), null, 'me')).toEqual(t)
    expect(t.fact).toBe(`${t.id} fact.`)
  })
  it('3. picks from the goal topics first, and never a seen card', () => {
    for (const monday of ['2026-12-21', '2026-12-28', '2027-01-04']) expect(['a', 'c']).toContain(weeklyTip(cards, monday, new Set(), 'lose')!.id)
    expect(weeklyTip(cards, '2026-12-21', new Set(['a', 'c']), 'lose')!.id).toBe('b')
    expect(weeklyTip(cards, '2026-12-21', new Set(['a', 'b', 'c']), 'lose')).toBeNull()
  })
})
