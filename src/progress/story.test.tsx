// @vitest-environment jsdom
// Spec T-158: "Since you started" on Progress, and the photo slider.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Progress } from './Progress'
import { memoryProgressStore } from './stores'
import { Photos } from './Photos'
import { memoryPhotoStore } from './photoStore'

afterEach(cleanup)

const TODAY = '2026-10-25'

describe('since you started (T-158)', () => {
  it('4. Progress opens with the story card', async () => {
    const store = memoryProgressStore(
      [
        { date: '2026-09-13', kg: 80 },
        { date: '2026-10-24', kg: 76 },
      ],
      [
        { date: '2026-09-13', waistCm: 92 },
        { date: '2026-10-20', waistCm: 89 },
      ],
    )
    render(<Progress store={store} goal="lose" today={TODAY} workoutCount={async () => 12} />)
    const card = await screen.findByRole('region', { name: 'Since you started' })
    expect(within(card).getByRole('heading').textContent).toBe('Since you started · 6 weeks')
    expect(await within(card).findByText('You did 12 workouts.')).toBeTruthy()
    expect(within(card).getByText('Your waist is 3 cm smaller.')).toBeTruthy()
    expect(within(card).getByText(/^You are \d(\.\d)? kg lighter\.$/)).toBeTruthy()
    // It sits above the weigh-in.
    expect(card.compareDocumentPosition(screen.getByLabelText('Today’s weight (kg)')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('5. in the first week, there is no story card yet', async () => {
    render(<Progress store={memoryProgressStore([{ date: '2026-10-22', kg: 70 }])} goal="lose" today={TODAY} />)
    await screen.findByLabelText('Today’s weight (kg)')
    expect(screen.queryByRole('region', { name: 'Since you started' })).toBeNull()
  })

  it('6. compare shows one photo over the other, with a slider between the dates', async () => {
    const store = memoryPhotoStore([
      { id: 'a', date: '2026-09-13', pose: 'front' },
      { id: 'b', date: '2026-10-24', pose: 'front' },
    ])
    render(<Photos store={store} today={TODAY} shrink={async (f) => f} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Compare two dates' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show one over the other' }))
    const slider = screen.getByRole('slider', { name: 'Slide between the two dates' })
    const later = screen.getByRole('img', { name: 'Front, 24 Oct' }) as HTMLImageElement
    expect(later.style.clipPath).toBe('inset(0 0 0 50%)')
    fireEvent.change(slider, { target: { value: '20' } })
    expect(later.style.clipPath).toBe('inset(0 0 0 20%)')
    expect(screen.getByRole('img', { name: 'Front, 13 Sept' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Show side by side' }))
    expect(screen.queryByRole('slider')).toBeNull()
  })
})
