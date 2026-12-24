// @vitest-environment jsdom
// Spec T-167: credits on the Me page.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { Credits } from './Credits'

afterEach(cleanup)

describe('credits (T-167)', () => {
  it('1. each credit shows with its link, and Open Food Facts with its licence', () => {
    render(<Credits />)
    const part = within(screen.getByRole('region', { name: 'Credits' }))
    const href = (name: string) => part.getByRole('link', { name }).getAttribute('href')
    expect(href('Open Food Facts')).toBe('https://world.openfoodfacts.org')
    expect(part.getByText(/© Open Food Facts contributors/)).toBeTruthy()
    expect(href('Read the Open Database License')).toBe('https://opendatacommons.org/licenses/odbl/1-0/')
    expect(href('USDA FoodData Central')).toBe('https://fdc.nal.usda.gov')
    expect(href('Inter and Sora')).toBeTruthy()
    expect(href('Read the SIL Open Font License')).toBe('https://openfontlicense.org')
    expect(part.getByText(/MIT License/)).toBeTruthy()
    for (const a of part.getAllByRole('link')) expect(a.getAttribute('rel')).toBe('noreferrer')
  })
})
