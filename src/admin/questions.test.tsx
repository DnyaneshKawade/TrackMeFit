// @vitest-environment jsdom
// Spec T-245: the admin Questions page.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Admin } from './Admin'
import { memoryAdmin } from './service'

afterEach(cleanup)

const misses = [
  { id: 1, question: 'is ashwagandha good for muscle', askedOn: '2026-12-20' },
  { id: 2, question: 'ashwagandha good for muscles', askedOn: '2026-12-22' },
  { id: 3, question: 'how much sodium per day', askedOn: '2026-12-23' },
]

describe('Questions page (T-245)', () => {
  it('2. content admins open Questions and see groups with counts', async () => {
    const service = memoryAdmin({ me: 'ed', level: 'content', step: 'on', askMisses: misses })
    render(<Admin service={service} me="ed" level="content" />)
    fireEvent.click(await screen.findByRole('tab', { name: 'Questions' }))
    const list = await screen.findByRole('list', { name: 'Unanswered questions' })
    const items = within(list).getAllByRole('listitem').map((li) => li.textContent)
    expect(items[0]).toContain('ashwagandha good for muscles')
    expect(items[0]).toContain('Asked 2 times · last on 22 Dec')
    expect(items[1]).toContain('Asked once · last on 23 Dec')
  })

  it('3. clearing a group removes all its questions', async () => {
    const service = memoryAdmin({ me: 'dk', level: 'owner', step: 'on', askMisses: misses })
    render(<Admin service={service} me="dk" level="owner" />)
    fireEvent.click(await screen.findByRole('tab', { name: 'Questions' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Clear "ashwagandha good for muscles"' }))
    await screen.findByText('how much sodium per day')
    await expect(service.askMisses()).resolves.toEqual([misses[2]])
    expect(screen.queryByText('ashwagandha good for muscles')).toBeNull()
  })
})
