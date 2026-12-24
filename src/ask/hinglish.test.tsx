// @vitest-environment jsdom
// Spec T-247: Ask answers in the language of the question.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ask, buildIndex, isHinglish } from '../engine/ask'
import { forYou, hello } from '../engine/askForYou'
import { AskBox } from './AskBox'
import { ASK_CARDS } from './cards'

afterEach(cleanup)

const askIt = (q: string) => {
  fireEvent.change(screen.getByLabelText('Your question'), { target: { value: q } })
  fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
}

describe('Hinglish answers (T-247)', () => {
  it('1. every card has a Hinglish version with the same shape', () => {
    const missing = ASK_CARDS.filter((c) => !c.hi || c.hi.answer.length < 2).map((c) => c.id)
    expect(missing).toEqual([])
    const noStep = ASK_CARDS.filter((c) => !!c.step !== !!c.hi?.step).map((c) => c.id)
    expect(noStep).toEqual([])
  })

  it('2. Hinglish questions are seen as Hinglish, English ones are not', () => {
    expect(ASK_CARDS.filter((c) => !isHinglish(c.hi!.q)).map((c) => c.id)).toEqual([])
    expect(ASK_CARDS.filter((c) => isHinglish(c.q)).map((c) => c.q)).toEqual([])
    expect(isHinglish('How much protein do I need?')).toBe(false)
    expect(isHinglish('kitna protein chahiye')).toBe(true)
  })

  it('3. each Hinglish question finds its own card', () => {
    const index = buildIndex(ASK_CARDS)
    const wrong = ASK_CARDS.filter((c) => ask(index, c.hi!.q).card?.id !== c.id).map((c) => `${c.id}: ${c.hi!.q}`)
    expect(wrong).toEqual([])
  })

  it('4. a Hinglish question gets a Hinglish answer on screen', async () => {
    render(<AskBox onClose={() => {}} me={{ firstName: 'Asha', weightKg: 60 }} />)
    askIt('mujhe kitna protein chahiye')
    expect(await screen.findByText('Asha, ye raha aapka jawab.')).toBeTruthy()
    expect(screen.getByText('Aapke liye')).toBeTruthy()
    expect(screen.getByText('Aaj ye try karo:')).toBeTruthy()
    expect(screen.queryByText('Try this today:')).toBeNull()
  })

  it('5. an English question still gets English', async () => {
    render(<AskBox onClose={() => {}} me={{ firstName: 'Asha' }} />)
    askIt('how much protein do I need')
    expect(await screen.findByText('Asha, here is what helps.')).toBeTruthy()
    expect(screen.queryByText('Aaj ye try karo:')).toBeNull()
  })

  it('6. personal lines come in Hinglish too', () => {
    const card = ASK_CARDS.find((c) => c.id === 'protein-how-much')!
    expect(forYou(card, { weightKg: 70, diet: 'veg' }, true)).toEqual([
      '70 kg par roz lagbhag 98 se 112 g lo.',
      'Achhe veg options: paneer, dahi, dal, chana aur soya.',
    ])
    expect(hello({ firstName: 'Ravi' }, true)).toBe('Ravi, ye raha aapka jawab.')
  })
})
