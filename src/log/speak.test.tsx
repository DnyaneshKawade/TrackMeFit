// @vitest-environment jsdom
// Spec T-194: speak to log with the phone's voice typing.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AddFood } from './AddFood'
import { localFinder } from '../food/finder'
import { createSearchIndex } from '../food/search'
import type { Food } from '../food/types'
import type { Listen } from './voice'

afterEach(cleanup)
beforeEach(() => localStorage.clear())

const roti: Food = { id: 'roti', name: 'Roti', source: 'trackMeFit', state: 'cooked', per100g: { kcal: 300, proteinG: 9, carbG: 50, fatG: 4 }, portions: [{ label: '1 roti', grams: 40 }] }
const dal: Food = { id: 'dal', name: 'Dal', source: 'trackMeFit', state: 'cooked', per100g: { kcal: 120, proteinG: 7, carbG: 15, fatG: 3 }, portions: [{ label: '1 katori', grams: 150 }] }

function setup(listen: Listen | null) {
  render(
    <AddFood
      meal="lunch"
      date="2026-11-02"
      index={localFinder(createSearchIndex([roti, dal]))}
      recent={[]}
      myFoods={[]}
      onAdd={async () => {}}
      onCreate={async (x) => ({ ...x, id: 'c1', source: 'user' })}
      onRemoveFood={async () => {}}
      onClose={() => {}}
      listen={listen}
    />,
  )
}

describe('speak to log (T-194, mic in T-240)', () => {
  it('1. the first time, it says who hears the sound; then the words fill the search and offer the meal', async () => {
    let handlers: Parameters<Listen>[0] | null = null
    setup((h) => ((handlers = h), { stop: () => h.onEnd() }))
    fireEvent.click(screen.getByRole('button', { name: 'Search by voice' }))
    const note = screen.getByRole('dialog', { name: 'Before you speak' })
    expect(note.textContent).toContain('On many phones, Google or Apple hears the sound to do this.')
    expect(note.textContent).toContain('We never get or keep the sound.')
    fireEvent.click(screen.getByRole('button', { name: 'Start speaking' }))
    expect(screen.getByRole('button', { name: 'Stop listening' })).toBeTruthy()
    act(() => handlers!.onText('two roti'))
    expect((screen.getByLabelText('Search foods') as HTMLInputElement).value).toBe('two roti')
    act(() => {
      handlers!.onText('two roti one katori dal')
      handlers!.onEnd()
    })
    expect((screen.getByLabelText('Search foods') as HTMLInputElement).value).toBe('two roti one katori dal')
    expect(screen.getByRole('button', { name: 'Add as one meal: 2 foods' })).toBeTruthy()
    // The note shows only once.
    fireEvent.click(screen.getByRole('button', { name: 'Search by voice' }))
    expect(screen.queryByRole('dialog', { name: 'Before you speak' })).toBeNull()
  })

  it('2. a blocked microphone says how to allow it; a phone with no voice typing points to the keyboard mic', () => {
    localStorage.setItem('tmf-voice-note-seen', '1')
    setup((h) => (h.onError('denied'), { stop: () => {} }))
    fireEvent.click(screen.getByRole('button', { name: 'Search by voice' }))
    expect(screen.getByRole('alert').textContent).toBe('Allow the microphone for this app in your phone settings.')
    expect(screen.getByRole('button', { name: 'Search by voice' })).toBeTruthy()
    cleanup()
    setup(null)
    fireEvent.click(screen.getByRole('button', { name: 'Search by voice' }))
    expect(screen.getByRole('alert').textContent).toBe('Voice search doesn’t work here. Tap the mic on your keyboard instead.')
    expect(document.activeElement).toBe(screen.getByLabelText('Search foods'))
  })
})
