// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Account } from './Account'
import { memoryDataStore } from './data'
import { memoryCoachStore } from '../coach/store'

afterEach(cleanup)

/** Opens one page of the Me menu (T-211). */
const go = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

const setup = (store = memoryDataStore(), page = 'Your data and privacy') => {
  let deleted = 0
  render(<Account store={store} onBack={() => {}} onDeleted={() => deleted++} />)
  go(page)
  return { store, deleted: () => deleted }
}

describe('Account page (T-042a5)', () => {
  it('2 (T-077). links to the privacy policy', () => {
    setup()
    go('Back')
    expect(screen.getByRole('link', { name: 'What’s new' }).getAttribute('href')).toBe('/changes.html')
    go('Your data and privacy')
    expect(screen.getByRole('link', { name: 'Read our privacy policy' }).getAttribute('href')).toBe('/privacy.html')
    expect(screen.getByRole('link', { name: 'Terms of use' }).getAttribute('href')).toBe('/terms.html')
    go('Back')
    go('About')
    expect(screen.getByText(/^Version \d{4}\.\d{2}\.\d{2}\.\d+/)).toBeTruthy()
  })

  it('1 (T-189). there is no raw download; a summary request is sent once', async () => {
    setup()
    expect(screen.queryByRole('button', { name: 'Download my data' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Food log' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Send me a summary of my data' }))
    const list = await screen.findByRole('list', { name: 'My requests' })
    expect(list.textContent).toContain('Please send me a summary of my data.')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send me a summary of my data' })).toHaveProperty('disabled', true))
  })

  it('5. asks for a change with a note and shows the answer', async () => {
    setup(
      memoryDataStore({
        requests: [{ id: 'r0', note: 'Lunch on 2 Oct is wrong', status: 'closed', answer: 'Removed it', createdAt: '2026-10-02T10:00:00Z', closedAt: '2026-10-04T10:00:00Z', kind: 'change' }],
      }),
    )
    const list = await screen.findByRole('list', { name: 'My requests' })
    expect(list.textContent).toContain('Our answer: Removed it')
    const send = screen.getByRole('button', { name: 'Send' })
    expect(send).toHaveProperty('disabled', true)
    fireEvent.change(screen.getByLabelText('What is wrong?'), { target: { value: 'My weight from 3 Oct is wrong' } })
    fireEvent.click(send)
    await screen.findByRole('status')
    const items = within(screen.getByRole('list', { name: 'My requests' })).getAllByRole('listitem')
    expect(items[0].textContent).toContain('My weight from 3 Oct is wrong')
    expect(items[0].textContent).toContain('Waiting for an answer.')
  })

  it('2. "Delete my account" runs only after typing DELETE, then signs out', async () => {
    const { store, deleted } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Delete my account' }))
    const yes = screen.getByRole('button', { name: 'Delete forever' })
    fireEvent.change(screen.getByLabelText('Type DELETE to say yes'), { target: { value: 'delete' } })
    expect(yes).toHaveProperty('disabled', true)
    fireEvent.change(screen.getByLabelText('Type DELETE to say yes'), { target: { value: 'DELETE' } })
    fireEvent.click(yes)
    await waitFor(() => expect(deleted()).toBe(1))
    expect(store.deleted).toBe(true)
  })

  it('3. an admin is told to be removed as admin first', async () => {
    const { deleted } = setup(memoryDataStore({ refuseDelete: 'remove them as admin first' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete my account' }))
    fireEvent.change(screen.getByLabelText('Type DELETE to say yes'), { target: { value: 'DELETE' } })
    fireEvent.click(screen.getByRole('button', { name: 'Delete forever' }))
    expect((await screen.findByRole('alert')).textContent).toBe('You are an admin. Ask another owner to remove you as admin first.')
    expect(deleted()).toBe(0)
  })
})

describe('sign out on all devices (T-090)', () => {
  it('1. signs out everywhere only after a confirm; Cancel does nothing', async () => {
    let calls = 0
    render(<Account store={memoryDataStore()} onBack={() => {}} onDeleted={() => {}} onSignOutAll={async () => void calls++} />)
    go('Sign-in and security')
    const part = screen.getByRole('region', { name: 'Sign out on all devices' })
    fireEvent.click(within(part).getByRole('button', { name: 'Sign out on all devices' }))
    fireEvent.click(within(part).getByRole('button', { name: 'Cancel' }))
    expect(calls).toBe(0)
    fireEvent.click(within(part).getByRole('button', { name: 'Sign out on all devices' }))
    expect(within(part).getByText('Sign out everywhere?')).toBeTruthy()
    fireEvent.click(within(part).getByRole('button', { name: 'Yes, sign out' }))
    await waitFor(() => expect(calls).toBe(1))
  })

  it('2. says so when it fails', async () => {
    render(<Account store={memoryDataStore()} onBack={() => {}} onDeleted={() => {}} onSignOutAll={() => Promise.reject(new Error('offline'))} />)
    go('Sign-in and security')
    fireEvent.click(screen.getByRole('button', { name: 'Sign out on all devices' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, sign out' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Couldn’t sign out. Check your connection.')
  })
})

describe('one tidy Account page (T-092)', () => {
  it('1. parts come in order and each shows what it is set to now', async () => {
    const opened: string[] = []
    const coach = memoryCoachStore({ coach: { id: 'l1', personId: 'k1', name: 'Kiran Rao', since: '2026-10-12T05:00:00Z' } })
    render(
      <Account
        store={memoryDataStore()}
        onBack={() => {}}
        onDeleted={() => {}}
        onSignOutAll={async () => {}}
        security={{ email: 'asha@example.com', signInWith: 'email' }}
        onDetails={() => opened.push('details')}
        coach={coach}
        onCoach={() => opened.push('coach')}
      />,
    )
    // T-211: Me is a short menu; each row opens its own page.
    const rows = within(screen.getByRole('navigation', { name: 'More about you and the app' })).getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    expect(rows).toEqual(['Settings', 'Sign-in and security', 'Coach and family', 'Help and feedback', 'Your data and privacy', 'About'])
    fireEvent.click(screen.getByRole('button', { name: 'See and change your details' }))
    go('Coach and family')
    expect((await screen.findByText(/You share your data with/)).textContent).toBe('You share your data with Kiran Rao since 12 Oct 2026.')
    fireEvent.click(screen.getByRole('button', { name: 'See what they see, or stop sharing' }))
    expect(opened).toEqual(['details', 'coach'])
  })

  it('2. with no coach it says nobody else sees the data', async () => {
    render(<Account store={memoryDataStore()} onBack={() => {}} onDeleted={() => {}} coach={memoryCoachStore()} onCoach={() => {}} />)
    go('Coach and family')
    expect(await screen.findByText('You have no coach. Nobody else sees your data.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Join a coach' })).toBeTruthy()
  })
})

describe('"I want to coach" (T-103)', () => {
  it('1. an adult asks once from the Account page, then sees the request is waiting', async () => {
    const store = memoryDataStore()
    render(<Account store={store} onBack={() => {}} onDeleted={() => {}} canCoach />)
    go('Coach and family')
    fireEvent.click(await screen.findByRole('button', { name: 'I want to coach' }))
    expect(screen.getByText('You keep this account. Your own log stays yours.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Tell us about your coaching (if you like)'), { target: { value: 'I train friends at my gym' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send my request' }))
    expect((await screen.findByRole('region', { name: 'Coach other people' })).textContent).toMatch(/We have your request from .+\. We will answer here\./)
    expect((await store.requests()).map((r) => [r.kind, r.note])).toEqual([['coach', 'I train friends at my gym']])
    expect(screen.queryByRole('button', { name: 'I want to coach' })).toBeNull()
  })

  it('1. coaches and teens don’t see it', () => {
    setup(undefined, 'Settings')
    expect(screen.queryByRole('region', { name: 'Coach other people' })).toBeNull()
    go('Back')
    expect(screen.queryByRole('button', { name: 'Coach and family' })).toBeNull()
  })
})

describe('kg or lb for gym weights (T-101)', () => {
  it('3. the Account page saves kg or lb', async () => {
    let unit: 'kg' | 'lb' = 'kg'
    const onChange = async (u: 'kg' | 'lb') => {
      unit = u
    }
    render(<Account store={memoryDataStore()} onBack={() => {}} onDeleted={() => {}} units={{ unit, onChange }} />)
    go('Settings')
    const part = screen.getByRole('region', { name: 'Units' })
    expect(within(part).getByRole('button', { name: 'kg' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(within(part).getByRole('button', { name: 'lb' }))
    await waitFor(() => expect(unit).toBe('lb'))
  })
})

describe('light or dark (T-101b)', () => {
  it('4. the Account page sets light or dark on this phone', () => {
    setup(undefined, 'Settings')
    const part = screen.getByRole('region', { name: 'Look' })
    expect(within(part).getByRole('button', { name: 'Phone setting' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(within(part).getByRole('button', { name: 'Dark' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('tmf-theme')).toBe('dark')
    fireEvent.click(within(part).getByRole('button', { name: 'Phone setting' }))
    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(localStorage.getItem('tmf-theme')).toBeNull()
  })
})

describe('withdraw a request (T-124)', () => {
  it('an open change request and an open coach request can be withdrawn; answered ones cannot', async () => {
    const at = '2026-10-10T10:00:00Z'
    const store = memoryDataStore({
      requests: [
        { id: 'a', note: 'Weight on 3 Oct is wrong', status: 'open', answer: '', createdAt: at, closedAt: null, kind: 'change' },
        { id: 'b', note: 'Old ask', status: 'closed', answer: 'Fixed', createdAt: '2026-10-01T10:00:00Z', closedAt: at, kind: 'change' },
        { id: 'c', note: 'I want to coach.', status: 'open', answer: '', createdAt: at, closedAt: null, kind: 'coach' },
      ],
    })
    render(<Account store={store} onBack={() => {}} onDeleted={() => {}} canCoach />)
    go('Your data and privacy')
    const list = within(await screen.findByRole('list', { name: 'My requests' }))
    expect(list.getAllByRole('button', { name: 'Withdraw' })).toHaveLength(2)
    fireEvent.click(list.getAllByRole('button', { name: 'Withdraw' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Yes, withdraw' }))
    await waitFor(async () => expect((await store.requests()).map((r) => r.id).sort()).toEqual(['b', 'c']))
    go('Back')
    go('Coach and family')
    const coach = within(await screen.findByRole('region', { name: 'Coach other people' }))
    fireEvent.click(coach.getByRole('button', { name: 'Withdraw my request' }))
    fireEvent.click(coach.getByRole('button', { name: 'Yes, withdraw' }))
    await waitFor(async () => expect((await store.requests()).map((r) => r.id)).toEqual(['b']))
  })
})
