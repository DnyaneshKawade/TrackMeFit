// @vitest-environment jsdom
// Spec T-163: phone alert switches in Me, and the one-time question on Today.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { PhoneAlerts } from './PhoneAlerts'
import { memoryAlertStore, alertsAsked, type PushResult } from '../settings/alerts'
import { FoodLog } from '../log/FoodLog'
import { memoryLogStore } from '../log/memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const phone = { endpoint: 'https://push.example/abc', p256dh: 'key', auth: 'secret' }
const granted = async (): Promise<PushResult> => ({ ok: true, address: phone })

describe('phone alerts (T-163)', () => {
  it('9. every switch starts off; turning one on asks the phone first, then saves', async () => {
    const store = memoryAlertStore()
    const enable = vi.fn(granted)
    render(<PhoneAlerts store={store} enable={enable} />)
    const food = await screen.findByRole('checkbox', { name: 'Food reminder' })
    expect(screen.getAllByRole('checkbox').map((c) => (c as HTMLInputElement).checked)).toEqual([false, false, false])
    fireEvent.click(food)
    await vi.waitFor(() => expect((food as HTMLInputElement).checked).toBe(true))
    expect(enable).toHaveBeenCalledOnce()
    expect(await store.switches()).toEqual({ food: true, weekly: false, coach: false })
    expect(store.phones).toEqual([phone])
    expect(screen.getByText('Two alerts a day at most. None from 10 pm to 8 am.')).toBeTruthy()
  })

  it('10. when the phone says no, the switch stays off and says why', async () => {
    const store = memoryAlertStore()
    render(<PhoneAlerts store={store} enable={async () => ({ ok: false, why: 'Alerts are blocked on this phone. You can allow them in your phone settings.' })} />)
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Coach messages' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Alerts are blocked on this phone. You can allow them in your phone settings.')
    expect(await store.switches()).toEqual({ food: false, weekly: false, coach: false })
  })

  it('11. Today asks once; "Not now" keeps it from asking again on this phone', async () => {
    const loadFoods = () => Promise.resolve(localFinder(createSearchIndex([])))
    const turnOn = vi.fn(async () => null)
    render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} userId="me" today="2026-10-22" alertAsk={async () => true} turnOnAlerts={turnOn} />)
    const ask = await screen.findByRole('region', { name: 'Phone alerts' })
    expect(ask.textContent).toMatch(/Two a day at most\. Never at night\./)
    fireEvent.click(within(ask).getByRole('button', { name: 'Not now' }))
    expect(screen.queryByRole('region', { name: 'Phone alerts' })).toBeNull()
    expect(alertsAsked('me')).toBe(true)
    expect(turnOn).not.toHaveBeenCalled()
  })

  it('12. "Yes, turn on" turns alerts on, or shows why it could not', async () => {
    const loadFoods = () => Promise.resolve(localFinder(createSearchIndex([])))
    const turnOn = vi.fn().mockResolvedValueOnce('This phone can’t show alerts from the app. On iPhone, add the app to your home screen first.').mockResolvedValueOnce(null)
    render(<FoodLog store={memoryLogStore([])} loadFoods={loadFoods} userId="me" today="2026-10-22" alertAsk={async () => true} turnOnAlerts={turnOn} />)
    const ask = await screen.findByRole('region', { name: 'Phone alerts' })
    fireEvent.click(within(ask).getByRole('button', { name: 'Yes, turn on' }))
    expect((await within(ask).findByRole('alert')).textContent).toMatch(/^This phone can’t show alerts/)
    fireEvent.click(within(ask).getByRole('button', { name: 'Yes, turn on' }))
    await vi.waitFor(() => expect(screen.queryByRole('region', { name: 'Phone alerts' })).toBeNull())
    expect(alertsAsked('me')).toBe(true)
  })
})
