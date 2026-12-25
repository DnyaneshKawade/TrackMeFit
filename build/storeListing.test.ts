import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { BANNED_IN_NAME, LISTING_EN, LISTING_HI, LISTINGS } from './storeListing'
import { EXERCISES } from '../src/training/exercises'
import { RECIPES } from '../src/food/indian/recipes'

// Spec T-266: the Play Store listing in English and Hindi.

describe('Play Store listing (T-266)', () => {
  it('1. every listing fits Play limits: name 30, short 80, full 4,000 characters', () => {
    for (const l of LISTINGS) {
      expect([...l.name].length, l.lang).toBeLessThanOrEqual(30)
      expect([...l.short].length, l.lang).toBeLessThanOrEqual(80)
      expect([...l.full].length, l.lang).toBeLessThanOrEqual(4000)
    }
  })

  it('2. no name uses price or ranking words, emoji or all capitals', () => {
    for (const l of LISTINGS) {
      const name = l.name.toLowerCase()
      for (const w of BANNED_IN_NAME) expect(name.includes(w), `${l.lang}: ${w}`).toBe(false)
      expect(/\p{Extended_Pictographic}/u.test(l.name + l.short + l.full), l.lang).toBe(false)
      expect(/\b[A-Z]{4,}\b/.test(l.full.replace(/\bUPI\b/g, '')), l.lang).toBe(false)
    }
  })

  it('3. the Hindi listing has the same sections and points as the English one', () => {
    const shape = (t: string) => t.split('\n\n').map((block) => block.split('\n').filter((x) => x.startsWith('•')).length)
    expect(shape(LISTING_HI.full)).toEqual(shape(LISTING_EN.full))
  })

  it('4. numbers in the listing match the app', () => {
    expect(LISTING_EN.full).toContain('Over 400 exercises')
    expect(EXERCISES.length).toBeGreaterThan(400)
    expect(LISTING_EN.full).toContain('Over 2,000 Indian dishes')
    expect(RECIPES.length).toBeGreaterThan(2000)
  })

  it('5. English sentences stay short (docs/words.md)', () => {
    const sentences = `${LISTING_EN.short} ${LISTING_EN.full}`
      .replace(/"[^"]*"/g, 'X').replace(/•/g, '').split(/[.!?]\s+|\n+/)
    for (const s of sentences) expect(s.trim().split(/\s+/).length, s).toBeLessThanOrEqual(20)
  })

  it('6. all six phone pictures exist', () => {
    for (const f of ['today', 'add-food', 'workouts', 'workout', 'progress', 'ask']) {
      expect(existsSync(new URL(`../public/screenshots/${f}.png`, import.meta.url)), f).toBe(true)
    }
  })
})
