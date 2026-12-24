import { describe, expect, it } from 'vitest'
import { SEEN_KEY, showWelcomeFirst } from './firstVisit'

// Spec T-224b: new visitors see the welcome page once.

const store = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }
}

describe('welcome page on a first visit (T-224b)', () => {
  it('4. a first visit shows it once; later visits and "Start free" go straight on', () => {
    const s = store()
    expect(showWelcomeFirst(s, '', true)).toBe(true)
    expect(s.m.get(SEEN_KEY)).toBe('1')
    expect(showWelcomeFirst(s, '', true)).toBe(false)
    const t = store()
    expect(showWelcomeFirst(t, '#start', true)).toBe(false)
    expect(showWelcomeFirst(t, '', true)).toBe(false)
  })

  it('5. not in a dev build, which has no welcome page', () => {
    expect(showWelcomeFirst(store(), '', false)).toBe(false)
  })
})
