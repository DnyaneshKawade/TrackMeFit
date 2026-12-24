// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { WeeklyTip } from './WeeklyTip'
import { ASK_EVENT } from './openAsk'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('"Did you know?" on Today (T-265)', () => {
  it('4. shows one tip; Read more opens Ask with its question; it stays all week', async () => {
    const heard = vi.fn()
    window.addEventListener(ASK_EVENT, heard)
    render(<WeeklyTip monday="2026-12-21" goal="lose" seed="me" />)
    const tip = await screen.findByRole('region', { name: 'Did you know?' })
    const q = tip.querySelector('.tip-q')!.textContent!.replace('Did you know? ', '')
    fireEvent.click(screen.getByRole('button', { name: 'Read more' }))
    expect((heard.mock.calls[0][0] as CustomEvent).detail).toBe(q)
    window.removeEventListener(ASK_EVENT, heard)
    cleanup()
    render(<WeeklyTip monday="2026-12-21" goal="gain" seed="other" />)
    expect((await screen.findByRole('region', { name: 'Did you know?' })).textContent).toContain(q)
  })

  it('5. Got it hides it for the week; next week brings a new tip', async () => {
    render(<WeeklyTip monday="2026-12-21" goal="lose" seed="me" />)
    const first = (await screen.findByRole('region', { name: 'Did you know?' })).textContent
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))
    expect(screen.queryByRole('region', { name: 'Did you know?' })).toBeNull()
    cleanup()
    render(<WeeklyTip monday="2026-12-21" goal="lose" seed="me" />)
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('region', { name: 'Did you know?' })).toBeNull()
    cleanup()
    render(<WeeklyTip monday="2026-12-28" goal="lose" seed="me" />)
    expect((await screen.findByRole('region', { name: 'Did you know?' })).textContent).not.toBe(first)
  })
})
