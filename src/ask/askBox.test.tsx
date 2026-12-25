// @vitest-environment jsdom
// Spec T-242: the Ask box answers from our own library.
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AppShell } from '../App'
import type { Account, AuthService } from '../auth/types'
import { memoryProfileStore } from '../profile/stores'
import { AskBox } from './AskBox'
import { openAsk } from './openAsk'

afterEach(cleanup)
beforeEach(() => localStorage.setItem('tmf-voice-note-seen', '1'))

const askIt = (q: string) => {
  fireEvent.change(screen.getByLabelText('Your question'), { target: { value: q } })
  fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
}

describe('Ask box (T-242)', () => {
  it('13. a Hinglish question shows the answer, a step to try, how sure it is, and other questions', async () => {
    render(<AskBox onClose={() => {}} listen={null} />)
    askIt('kitna protein chahiye roz')
    // Since T-247 a Hinglish question gets the Hinglish version of the card.
    const answer = await screen.findByRole('article', { name: 'Roz kitna protein chahiye?' })
    expect(answer.textContent).toContain('har kg vajan par 1.6 g protein')
    expect(answer.textContent).toContain('Aaj ye try karo:')
    expect(answer.textContent).toContain('Kayi achhi studies yahi kehti hain.')
    fireEvent.click(screen.getByRole('button', { name: 'Vegetarian log protein kaise poora kare?' }))
    expect(await screen.findByRole('article', { name: 'Vegetarian log protein kaise poora kare?' })).toBeTruthy()
  })

  it('14. a question we cannot answer is saved once with no name; an off-topic one is not saved', async () => {
    const onMiss = vi.fn()
    const { rerender } = render(<AskBox onClose={() => {}} onMiss={onMiss} listen={null} />)
    askIt('is astaxanthin good for muscle')
    expect((await screen.findByRole('status')).textContent).toContain("We don't have an answer for this yet.")
    rerender(<AskBox onClose={() => {}} onMiss={(q) => onMiss(q)} listen={null} />)
    expect(onMiss).toHaveBeenCalledTimes(1)
    expect(onMiss).toHaveBeenCalledWith('is astaxanthin good for muscle')
    askIt('who won the election')
    await screen.findByText('I only know about fitness, food and health.')
    expect(onMiss).toHaveBeenCalledTimes(1)
  })

  it('15. chest pain gets the see-a-doctor answer with a clear note', async () => {
    render(<AskBox onClose={() => {}} listen={null} />)
    askIt('chest pain while running')
    const answer = await screen.findByRole('article', { name: 'When should I see a doctor?' })
    expect(answer.textContent).toContain('Call 112')
    expect(answer.textContent).toContain('This is not medical advice.')
  })

  it('16. Ask in the top bar opens the box, another screen can open it with a question, and Back closes it', async () => {
    const user: Account = { id: 'u1', email: 'asha@gmail.com', name: 'Asha', role: 'user' }
    const auth: AuthService = {
      signUp: vi.fn(),
      signIn: vi.fn(),
      signInWithGoogle: vi.fn(),
      chooseRole: vi.fn().mockResolvedValue(undefined),
      resetPassword: vi.fn(),
      signOut: vi.fn().mockResolvedValue(undefined),
      current: vi.fn().mockResolvedValue(user),
      onChange: vi.fn().mockReturnValue(() => {}),
    }
    const profiles = memoryProfileStore({ fullName: 'Asha', sex: 'female', birthDate: '1995-06-15', heightCm: 160, activity: 'desk', trainingDays: 3, experience: 'beginner', goal: 'lose', dietPref: 'veg', onboardedAt: '2026-10-12T10:00:00Z' })
    render(<AppShell auth={auth} profileStoreFor={() => profiles} />)
    await screen.findByRole('region', { name: 'Breakfast' })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    expect(await screen.findByRole('heading', { name: 'Ask a question' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(await screen.findByRole('region', { name: 'Breakfast' })).toBeTruthy()
    act(() => openAsk('Why is my weight not going down?'))
    expect(await screen.findByRole('article', { name: 'Why is my weight not going down?' })).toBeTruthy()
  })

  it('17. answers greet by first name and add a For you line from the profile (T-246)', async () => {
    const user: Account = { id: 'u1', email: 'asha@gmail.com', name: 'Asha', role: 'user' }
    const auth: AuthService = {
      signUp: vi.fn(),
      signIn: vi.fn(),
      signInWithGoogle: vi.fn(),
      chooseRole: vi.fn().mockResolvedValue(undefined),
      resetPassword: vi.fn(),
      signOut: vi.fn().mockResolvedValue(undefined),
      current: vi.fn().mockResolvedValue(user),
      onChange: vi.fn().mockReturnValue(() => {}),
    }
    const profiles = memoryProfileStore({ fullName: 'Asha Rao', sex: 'female', birthDate: '1995-06-15', heightCm: 160, activity: 'desk', trainingDays: 3, experience: 'beginner', goal: 'lose', dietPref: 'veg', onboardedAt: '2026-10-12T10:00:00Z' })
    render(<AppShell auth={auth} profileStoreFor={() => profiles} />)
    await screen.findByRole('region', { name: 'Breakfast' })
    act(() => openAsk('How much protein do I need?'))
    const answer = await screen.findByRole('article', { name: 'How much protein do I need?' })
    expect(answer.textContent).toContain('Asha, here is what helps.')
    expect(screen.getByLabelText('For you').textContent).toContain('Good veg picks')
  })

  it('18. the Ask button is a pill with an icon, styled by the main stylesheet (T-246)', () => {
    const css = readFileSync('src/index.css', 'utf8')
    expect(css).toMatch(/\.topbar \.ask-ask \{[^}]*border-radius: 22px/)
    expect(readFileSync('src/ask/ask.css', 'utf8')).not.toContain('.ask-ask')
  })
})
