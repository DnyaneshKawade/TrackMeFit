// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { ShareAsk, ShareResult } from './ResultShare'
import { memoryCoachStore } from './store'

// Spec T-292: share a result only after the client says yes.

afterEach(cleanup)
const weighIns = [
  { date: '2026-10-01', kg: 82 },
  { date: '2026-12-10', kg: 75.8 },
]
const TEXT = 'Down 6.2 kg in 10 weeks with my Track Me Fit coach.'

describe('result share screens (T-292)', () => {
  it('6. the coach asks, the client says yes, then the coach can share', async () => {
    const store = memoryCoachStore()
    render(<ShareResult store={store} linkId="L1" first="Asha" weighIns={weighIns} />)
    const coach = await screen.findByRole('region', { name: 'Share a result' })
    expect(within(coach).queryByRole('button', { name: 'Share' })).toBeNull()
    fireEvent.click(within(coach).getByRole('button', { name: 'Ask Asha' }))
    expect(await within(coach).findByText(`Waiting for Asha to say yes to: “${TEXT}”`)).toBeTruthy()
    cleanup()

    render(<ShareAsk store={store} linkId="L1" coachFirst="Kiran" />)
    const client = await screen.findByRole('region', { name: 'Share your result' })
    expect(within(client).getByText(`“${TEXT}”`)).toBeTruthy()
    fireEvent.click(within(client).getByRole('button', { name: 'Yes, share it' }))
    expect((await screen.findByRole('status')).textContent).toBe('Thanks. Kiran can share it now.')
    cleanup()

    const share = vi.fn(async () => {})
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    render(<ShareResult store={store} linkId="L1" first="Asha" weighIns={weighIns} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Share' }))
    expect(share).toHaveBeenCalledWith({ text: TEXT })
  })
  it('7. a client can say no, and nothing shows when the change is small', async () => {
    const store = memoryCoachStore()
    await store.askResultShare!('L1', TEXT)
    render(<ShareAsk store={store} linkId="L1" coachFirst="Kiran" />)
    fireEvent.click(await screen.findByRole('button', { name: 'No' }))
    expect((await screen.findByRole('status')).textContent).toBe('Okay. Kiran won’t share it.')
    expect((await store.resultShares!('L1'))[0].status).toBe('no')
    cleanup()
    const { container } = render(<ShareResult store={memoryCoachStore()} linkId="L2" first="Ravi" weighIns={[{ date: '2026-12-01', kg: 70 }]} />)
    await new Promise((r) => setTimeout(r, 0))
    expect(container.textContent).toBe('')
  })
})
