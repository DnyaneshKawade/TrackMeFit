// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { GUIDE, TOPICS, searchGuide } from './cards'
import { Clients } from '../Clients'
import { memoryCoachStore } from '../store'

// Spec T-296: the coach guide.

afterEach(cleanup)

describe('coach guide (T-296)', () => {
  it('1. every topic has cards, and each card has steps, findings and studies', () => {
    for (const t of TOPICS) expect(GUIDE.filter((c) => c.topic === t).length).toBeGreaterThanOrEqual(4)
    expect(new Set(GUIDE.map((c) => c.id)).size).toBe(GUIDE.length)
    for (const c of GUIDE) {
      expect(c.doThis.length).toBeGreaterThan(0)
      expect(c.says.length).toBeGreaterThan(0)
      expect(c.studies.length).toBeGreaterThan(0)
    }
  })

  it('2. search finds cards by any word, and topics filter', () => {
    expect(searchGuide('pcos').map((c) => c.id)).toEqual(['pcos'])
    expect(searchGuide('weight stops').map((c) => c.id)).toContain('plateau')
    expect(searchGuide('', 'Safety').every((c) => c.topic === 'Safety')).toBe(true)
    expect(searchGuide('zzzz')).toEqual([])
  })

  it('3. the coach opens the guide from Clients, searches and reads a card', async () => {
    render(<Clients store={memoryCoachStore({ clients: [] })} coachId="c1" today="2026-12-26" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Coach guide: what the research says' }))
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search the guide' }), { target: { value: 'sleep' } })
    const list = screen.getByRole('list', { name: 'Guide cards' })
    expect(within(list).getByText('Sleep')).toBeTruthy()
    expect(within(list).getByText('Hold calorie cuts while sleep is under 6 hours.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'All clients' }))
    expect(await screen.findByRole('button', { name: 'Coach guide: what the research says' })).toBeTruthy()
  })
})
