// @vitest-environment jsdom
// Spec T-226: add to home screen.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { InstallCard } from './InstallCard'
import { installCard, setInstallEvent, type InstallEvent } from './install'

afterEach(() => {
  cleanup()
  localStorage.clear()
  setInstallEvent(null)
})

const base = { canPrompt: true, standalone: false, firstUse: '2026-12-01', hiddenOn: null, today: '2026-12-04' }
const fakeEvent = (outcome: 'accepted' | 'dismissed' = 'accepted') => {
  const prompt = vi.fn(() => Promise.resolve())
  return { e: { prompt, userChoice: Promise.resolve({ outcome }) } as unknown as InstallEvent, prompt }
}

describe('add to home screen (T-226)', () => {
  it('1. shows only from the third day, when the browser can install and the app is not installed', () => {
    expect(installCard(base).show).toBe(true)
    expect(installCard({ ...base, today: '2026-12-03' })).toEqual({ show: false, reason: 'Wait until the third day of use.' })
    expect(installCard({ ...base, standalone: true }).show).toBe(false)
    expect(installCard({ ...base, canPrompt: false }).show).toBe(false)
    expect(installCard({ ...base, firstUse: null }).show).toBe(false)
  })

  it('2. "Not now" hides it for 30 days', () => {
    expect(installCard({ ...base, hiddenOn: '2026-12-04', today: '2027-01-02' }).show).toBe(false)
    expect(installCard({ ...base, hiddenOn: '2026-12-04', today: '2027-01-03' }).show).toBe(true)
  })

  it('3. the card notes the first day, then asks on day 3 and opens the phone’s install box', async () => {
    render(<InstallCard today="2026-12-01" />)
    expect(localStorage.getItem('tmf-first-use')).toBe('2026-12-01')
    const { e, prompt } = fakeEvent()
    setInstallEvent(e)
    expect(screen.queryByRole('region', { name: 'Add to home screen' })).toBeNull()
    cleanup()
    render(<InstallCard today="2026-12-04" />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to home screen' }))
    expect(prompt).toHaveBeenCalled()
    // After the phone's box closes, the card goes away.
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Add to home screen' })).toBeNull())
  })

  it('4. "Not now" hides the card and remembers the day', () => {
    localStorage.setItem('tmf-first-use', '2026-12-01')
    setInstallEvent(fakeEvent().e)
    render(<InstallCard today="2026-12-05" />)
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    expect(screen.queryByRole('region', { name: 'Add to home screen' })).toBeNull()
    expect(localStorage.getItem('tmf-install-hidden')).toBe('2026-12-05')
  })
})
