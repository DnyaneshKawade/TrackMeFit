// @vitest-environment jsdom
// Spec T-140a: "Send feedback" on Me, and the owners' Feedback page.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Account } from '../account/Account'
import { memoryDataStore } from '../account/data'
import { Feedback } from './Feedback'
import { FEEDBACK_PAGE, memoryAdmin, type FeedbackRow } from './service'

afterEach(cleanup)

const note = (id: string, over: Partial<FeedbackRow> = {}): FeedbackRow => ({
  id,
  personId: `p-${id}`,
  email: `${id}@example.com`,
  name: '',
  kind: 'idea',
  note: 'Please add water tracking',
  createdAt: '2026-10-20T10:00:00Z',
  ...over,
})

describe('feedback (T-140a)', () => {
  it('4. people send feedback from Me, with what it is about', async () => {
    const store = memoryDataStore()
    render(<Account store={store} onDeleted={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Help and feedback' }))
    const part = screen.getByRole('region', { name: 'Send feedback' })
    const send = within(part).getByRole('button', { name: 'Send feedback' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)
    fireEvent.click(within(part).getByRole('button', { name: 'An idea' }))
    fireEvent.change(within(part).getByLabelText('Your message'), { target: { value: ' Please add water tracking ' } })
    fireEvent.click(send)
    expect(await within(part).findByRole('status')).toHaveProperty('textContent', 'Thank you. Your message is sent.')
    expect(store.feedback).toEqual([{ kind: 'idea', note: 'Please add water tracking' }])
    expect((within(part).getByLabelText('Your message') as HTMLTextAreaElement).value).toBe('')
  })

  it('5. owners see who comes back by week, and feedback newest first, a page at a time', async () => {
    const many = Array.from({ length: FEEDBACK_PAGE + 1 }, (_, k) => note(`n${String(k).padStart(2, '0')}`, { createdAt: `2026-09-${String((k % 28) + 1).padStart(2, '0')}T10:00:00Z` }))
    const service = memoryAdmin({
      me: 'dk',
      level: 'owner',
      step: 'on',
      feedback: [...many, note('new', { name: 'Asha', kind: 'problem', note: 'Search is slow', createdAt: '2026-10-21T10:00:00Z' })],
      comeBack: [
        { weekStart: '2026-10-19', joined: 4, reached2: 0, back2: 0, reached4: 0, back4: 0 },
        { weekStart: '2026-09-21', joined: 5, reached2: 5, back2: 3, reached4: 5, back4: 2 },
      ],
    })
    render(<Feedback service={service} />)
    const table = await within(screen.getByRole('region', { name: 'Who comes back' })).findByRole('table')
    const rows = within(table).getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell').map((c) => c.textContent))
    expect(rows).toEqual([
      ['19 Oct 2026', '4', 'Not yet', 'Not yet'],
      ['21 Sept 2026', '5', '3 of 5', '2 of 5'],
    ])
    const list = await screen.findByRole('list', { name: 'Feedback notes' })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(FEEDBACK_PAGE)
    expect(items[0].textContent).toBe('Something is wrong · Asha · 21 Oct 2026Search is slow')
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }))
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(FEEDBACK_PAGE + 2))
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull()
  })
})
