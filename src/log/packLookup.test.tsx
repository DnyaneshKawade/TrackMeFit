// @vitest-environment jsdom
// A pack we don't have is looked up on Open Food Facts (spec T-018d).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AddFood } from './AddFood'
import { localFinder, type FoodFinder } from '../food/finder'
import { createSearchIndex } from '../food/search'
import { OFF_ATTRIBUTION } from '../food/off'
import type { Food } from '../food/types'

afterEach(cleanup)

const CODE = '8901063010321'
const marie: Food = {
  id: `off:${CODE}`,
  name: 'Marie Gold Biscuits',
  brand: 'Britannia',
  state: 'asSold',
  per100g: { kcal: 444, proteinG: 7.5, carbG: 76, fatG: 12.3 },
  portions: [{ label: '1 serving', grams: 25 }],
  source: 'openFoodFacts',
  barcode: CODE,
}

async function setup(lookupPack: FoodFinder['lookupPack']) {
  render(
    <AddFood
      meal="snacks"
      date="2026-10-30"
      index={{ ...localFinder(createSearchIndex([])), lookupPack }}
      recent={[]}
      myFoods={[]}
      onAdd={async () => {}}
      onCreate={async (f) => ({ ...f, id: 'custom:1', source: 'user' })}
      onRemoveFood={async () => {}}
      onClose={() => {}}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Scan' }))
  fireEvent.change(await screen.findByLabelText('Barcode number'), { target: { value: CODE } })
  fireEvent.click(screen.getByRole('button', { name: 'Find' }))
}

describe('pack lookup on Open Food Facts (T-018d)', () => {
  it('7. a pack we don’t have is found on Open Food Facts and opens ready to log, with the credit', async () => {
    const lookup = vi.fn(async () => marie)
    await setup(lookup)
    expect(await screen.findByRole('button', { name: 'Add to Snacks' })).toBeTruthy()
    expect(screen.getByText(/Marie Gold Biscuits/)).toBeTruthy()
    expect(screen.getByText(OFF_ATTRIBUTION)).toBeTruthy()
    expect(lookup).toHaveBeenCalledWith(CODE)
  })

  it('8. when nobody has it, or the lookup fails, the pack can still be added by hand', async () => {
    await setup(async () => null)
    expect(await screen.findByText('We don’t have this pack yet.')).toBeTruthy()
    cleanup()
    await setup(async () => {
      throw new Error('offline')
    })
    expect(await screen.findByText('We don’t have this pack yet.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add it as a new food' })).toBeTruthy()
  })
})
