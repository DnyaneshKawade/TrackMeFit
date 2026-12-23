// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { YourCoach } from './YourCoach'
import { memoryCoachStore } from './store'

afterEach(cleanup)

const type = async (value: string) => fireEvent.change(await screen.findByLabelText('Coach code'), { target: { value } })
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('your coach (T-026a)', () => {
  it('2. joins a coach with their code and shows the coach’s name', async () => {
    const store = memoryCoachStore({ codes: { ABCDE12345: 'Coach K' } })
    render(<YourCoach store={store} />)
    await type('abcde-12345')
    click('Next')
    fireEvent.click(await screen.findByRole('button', { name: 'Share with Coach K' }))
    expect((await screen.findByText(/You’re working with/)).textContent).toMatch(/^You’re working with Coach K\. Sharing since/)
    expect(screen.getByText(/Your coach can see your food, workouts, weight and measurements/)).toBeTruthy()
    expect((await store.myCoach())?.name).toBe('Coach K')
  })

  it('2 (T-026i). a code from a full coach says so and changes nothing', async () => {
    const store = memoryCoachStore({ codes: { ABCDE12345: 'Coach K' }, fullCodes: ['ABCDE12345'] })
    render(<YourCoach store={store} />)
    await type('ABCDE-12345')
    click('Next')
    expect((await screen.findByRole('alert')).textContent).toBe('This coach has no space for new clients right now. Ask them about it.')
    expect(await store.myCoach()).toBeNull()
  })

  it('3. a wrong code changes nothing and says to ask for a new one', async () => {
    const store = memoryCoachStore({ codes: { ABCDE12345: 'Coach K' } })
    render(<YourCoach store={store} />)
    await type('ZZZZZ99999')
    click('Next')
    expect((await screen.findByRole('alert')).textContent).toBe('That code didn’t work. Ask your coach for a new one.')
    expect(await store.myCoach()).toBeNull()
  })

  it('5. stops sharing after a confirm', async () => {
    const store = memoryCoachStore({ coach: { id: 'l1', personId: 'c1', name: 'Coach K' } })
    render(<YourCoach store={store} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Stop sharing with your coach' }))
    expect(screen.getByText('Stop sharing with Coach K?')).toBeTruthy()
    click('Yes, stop')
    expect(await screen.findByLabelText('Coach code')).toBeTruthy()
    expect(await store.myCoach()).toBeNull()
  })
})

describe('ask before sharing (T-087)', () => {
  it('1. the code shows the coach’s name and everything they will see; nothing is shared until yes', async () => {
    const store = memoryCoachStore({ codes: { ABCDE12345: 'Kiran Rao' } })
    render(<YourCoach store={store} />)
    await type('ABCDE-12345')
    click('Next')
    expect((await screen.findByText(/This code is from/)).textContent).toBe('This code is from Kiran Rao. If you say yes, they will see:')
    const items = screen.getAllByRole('listitem').map((li) => li.textContent)
    expect(items).toContain('Your signup answers')
    expect(items).toContain('Your weight and measurements')
    expect(await store.myCoach()).toBeNull()
    click('Share with Kiran Rao')
    expect(await screen.findByText(/Sharing since/)).toBeTruthy()
    expect((await store.myCoach())?.since).toBeTruthy()
  })

  it('2. Cancel shares nothing and the code still works later', async () => {
    const store = memoryCoachStore({ codes: { ABCDE12345: 'Kiran Rao' } })
    render(<YourCoach store={store} />)
    await type('ABCDE-12345')
    click('Next')
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(await screen.findByLabelText('Coach code')).toBeTruthy()
    expect(await store.myCoach()).toBeNull()
    expect(await store.lookup('ABCDE12345')).toBe('Kiran Rao')
  })
})

describe('tell the other side when a link ends (T-094)', () => {
  it('1. the client sees that the coach ended it, and that the data stays theirs', async () => {
    const store = memoryCoachStore({ ends: [{ linkId: 'l1', name: 'Kiran Rao', endedAt: '2026-11-12T06:00:00Z', by: 'them' }] })
    render(<YourCoach store={store} />)
    expect(await screen.findByText('Kiran Rao ended your coaching on 12 Nov. Your data stays yours.')).toBeTruthy()
  })

  it('3. a link the person ended themselves shows no note', async () => {
    const store = memoryCoachStore({ coach: { id: 'l1', personId: 'k1', name: 'Coach K' } })
    render(<YourCoach store={store} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Stop sharing with your coach' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, stop' }))
    expect(await screen.findByLabelText('Coach code')).toBeTruthy()
    expect(screen.queryByText(/ended your coaching/)).toBeNull()
  })
})

describe('choose what your coach sees (T-096)', () => {
  it('6. photos and health answers start off; each switch saves at once', async () => {
    const store = memoryCoachStore({ codes: { ABCDE12345: 'Kiran Rao' } })
    render(<YourCoach store={store} />)
    await type('ABCDE-12345')
    click('Next')
    expect(await screen.findByText('Your photos and health answers stay private. You can share them after this.')).toBeTruthy()
    click('Share with Kiran Rao')
    const photos = (await screen.findByRole('checkbox', { name: 'Progress photos' })) as HTMLInputElement
    const health = screen.getByRole('checkbox', { name: 'Health answers' }) as HTMLInputElement
    expect([photos.checked, health.checked]).toEqual([false, false])
    fireEvent.click(photos)
    await waitFor(() => expect(photos.checked).toBe(true))
    expect((await store.myCoach())?.shares).toEqual({ photos: true, health: false })
    fireEvent.click(health)
    await waitFor(() => expect(health.checked).toBe(true))
    fireEvent.click(photos)
    await waitFor(() => expect(photos.checked).toBe(false))
    expect((await store.myCoach())?.shares).toEqual({ photos: false, health: true })
  })
})
