// Spec T-246: Ask answers that fit the person.
import { describe, expect, it } from 'vitest'
import { ASK_CARDS } from '../ask/cards'
import { forYou, hello } from './askForYou'

const card = (id: string) => ASK_CARDS.find((c) => c.id === id)!

describe('For you lines (T-246)', () => {
  it('1. protein, water, diet and goal lines use what we know', () => {
    expect(forYou(card('protein-how-much'), { weightKg: 72.4, diet: 'veg' })).toEqual([
      'At 72 kg, aim for about 101 to 115 g a day.',
      'Good veg picks: paneer, curd, dal, chana and soya.',
    ])
    expect(forYou(card('protein-how-much'), { weightKg: 72, proteinG: 120 })[0]).toBe('Your protein target is 120 g a day.')
    expect(forYou(card('water-how-much'), { weightKg: 70 })).toEqual(['At 70 kg, about 2.5 litres a day is a good start.'])
    expect(forYou(card('loss-how'), { kcal: 1800, goal: 'lose' })).toEqual(['Your target is 1800 calories a day.', 'Your goal is to lose fat, so keep protein high.'])
    expect(forYou(card('indian-rice'), { weightKg: 70, kcal: 1800 })).toEqual([])
    expect(forYou(card('loss-how'), {})).toEqual([])
  })

  it('2. health answers come first', () => {
    expect(forYou(card('protein-how-much'), { weightKg: 70, medical: { kidney: true } })).toEqual(['You told us about kidney trouble. Ask your doctor how much protein is right.'])
    expect(forYou(card('loss-how'), { kcal: 1800, goal: 'lose', medical: { eatingDisorder: true } })).toEqual([])
    expect(forYou(card('cond-diabetes'), { medical: { diabetes: true } })[0]).toContain('diabetes')
  })

  it('3. the greeting uses the first name, or nothing', () => {
    expect(hello({ firstName: 'Asha' })).toBe('Asha, here is what helps.')
    expect(hello({ firstName: ' ' })).toBeNull()
    expect(hello({})).toBeNull()
  })
})
