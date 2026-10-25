// @vitest-environment jsdom
// Scan a pack in Add food (spec T-018c).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AddFood } from './AddFood'
import { localFinder } from '../food/finder'
import { createSearchIndex } from '../food/search'
import type { Food } from '../food/types'
import type { NewCustomFood } from '../food/custom'
import { a11yProblems } from '../test/axe'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const parleG: Food = {
  id: 'off:8901063010321',
  name: 'Parle-G',
  brand: 'Parle',
  state: 'asSold',
  per100g: { kcal: 450, proteinG: 7, carbG: 77, fatG: 12.5 },
  portions: [],
  source: 'openFoodFacts',
  barcode: '8901063010321',
}

function setup() {
  const onCreate = vi.fn(async (f: NewCustomFood): Promise<Food> => ({ ...f, id: 'custom:1', source: 'user' }))
  render(
    <AddFood
      meal="snacks"
      date="2026-10-25"
      index={localFinder(createSearchIndex([parleG]))}
      recent={[]}
      myFoods={[]}
      onAdd={async () => {}}
      onCreate={onCreate}
      onRemoveFood={async () => {}}
      onClose={() => {}}
    />,
  )
  return { onCreate }
}

const typeCode = async (code: string) => {
  fireEvent.click(screen.getByRole('button', { name: 'Scan' }))
  fireEvent.change(await screen.findByLabelText('Barcode number'), { target: { value: code } })
  fireEvent.click(screen.getByRole('button', { name: 'Find' }))
}

describe('scan a pack (T-018c)', () => {
  it('4. typing the number opens the pack’s amount screen', async () => {
    setup()
    await typeCode('8901063010321')
    expect(await screen.findByText(/Parle-G/)).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Add to Snacks' })).toBeTruthy()
  })

  it('5. a typing mistake says so, and a pack we don’t have can be added with its barcode', async () => {
    const { onCreate } = setup()
    await typeCode('8901063010322')
    expect((await screen.findByRole('alert')).textContent).toContain('Type all the numbers')
    fireEvent.change(screen.getByLabelText('Barcode number'), { target: { value: '96385074' } })
    fireEvent.click(screen.getByRole('button', { name: 'Find' }))
    expect(await screen.findByText('We don’t have this pack yet.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Add it as a new food' }))
    expect(await screen.findByText('Barcode 96385074. Next time, scanning it finds this food.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Masala chips' } })
    fireEvent.change(screen.getByLabelText('Calories per 100 g'), { target: { value: '540' } })
    fireEvent.change(screen.getByLabelText('Fat (g)'), { target: { value: '34' } })
    fireEvent.change(screen.getByLabelText('Carbs (g)'), { target: { value: '53' } })
    fireEvent.change(screen.getByLabelText('Protein (g)'), { target: { value: '6' } })
    fireEvent.submit(screen.getByRole('form', { name: 'New food' }))
    await waitFor(() => expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ name: 'Masala chips', barcode: '96385074' })))
  })

  it('6. on a phone with a barcode reader, the camera finds the pack and then turns off', async () => {
    const stop = vi.fn()
    vi.stubGlobal('BarcodeDetector', class {
      async detect() {
        return [{ rawValue: '8901063010321' }]
      }
    })
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => ({ getTracks: () => [{ stop }] }) } })
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Scan' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Open camera' }))
    expect(await screen.findByRole('button', { name: 'Add to Snacks' })).toBeTruthy()
    expect(stop).toHaveBeenCalled()
  })

  it('7. without a reader, it says to type the number', async () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Scan' }))
    expect(await screen.findByText('This phone can’t scan here. Type the number under the bars instead.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Open camera' })).toBeNull()
    expect(await a11yProblems()).toEqual([])
  })
})
