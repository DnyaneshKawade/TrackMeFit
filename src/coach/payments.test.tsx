// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { ClientPayments, PayCoach, PaySettingsForm } from './Payments'
import { memoryCoachStore } from './store'

// Spec T-142: coach payments by UPI.

afterEach(cleanup)
const TODAY = '2026-12-25'

describe('payment screens (T-142)', () => {
  it('6. the coach saves a UPI ID and fee, with checks', async () => {
    const store = memoryCoachStore()
    render(<PaySettingsForm store={store} />)
    const section = await screen.findByRole('region', { name: 'Payments' })
    fireEvent.change(within(section).getByLabelText('Your UPI ID'), { target: { value: 'coachk' } })
    fireEvent.change(within(section).getByLabelText('Fee for 30 days, in ₹'), { target: { value: '2000' } })
    fireEvent.click(within(section).getByRole('button', { name: 'Save' }))
    expect((await within(section).findByRole('alert')).textContent).toBe('Check your UPI ID. It looks like name@bank.')
    fireEvent.change(within(section).getByLabelText('Your UPI ID'), { target: { value: 'coachk@okaxis' } })
    fireEvent.click(within(section).getByRole('button', { name: 'Save' }))
    await within(section).findByRole('status')
    expect(await store.paySettings!()).toEqual({ upiId: 'coachk@okaxis', monthlyFee: 2000 })
  })
  it('7. the client pays by UPI and taps "I paid"; the coach taps "Got it"', async () => {
    const store = memoryCoachStore()
    await store.savePaySettings!({ upiId: 'coachk@okaxis', monthlyFee: 2000 })
    render(<PayCoach store={store} linkId="L1" coachId="C1" coachName="Coach K" today={TODAY} />)
    const pay = await screen.findByRole('region', { name: 'Pay your coach' })
    expect(within(pay).getByRole('link', { name: 'Pay ₹2,000 by UPI' }).getAttribute('href')).toBe('upi://pay?pa=coachk%40okaxis&pn=Coach+K&am=2000&cu=INR&tn=Coaching+fee')
    fireEvent.click(within(pay).getByRole('button', { name: 'I paid' }))
    expect(await within(pay).findByText('Coach to check')).toBeTruthy()
    cleanup()
    render(<ClientPayments store={store} linkId="L1" today={TODAY} />)
    const coachSide = await screen.findByRole('region', { name: 'Payment' })
    expect(within(coachSide).getByText('Paid 25 Dec. Next due 24 Jan. Waiting for the coach to check.')).toBeTruthy()
    fireEvent.click(within(coachSide).getByRole('button', { name: 'Got it' }))
    expect(await within(coachSide).findByText('Got it ✓')).toBeTruthy()
    expect((await store.payments!('L1'))[0].status).toBe('confirmed')
  })
  it('8. the coach records a cash payment', async () => {
    const store = memoryCoachStore()
    await store.savePaySettings!({ upiId: 'coachk@okaxis', monthlyFee: 1500 })
    render(<ClientPayments store={store} linkId="L2" today={TODAY} />)
    const section = await screen.findByRole('region', { name: 'Payment' })
    expect(within(section).getByText('No payment yet.')).toBeTruthy()
    fireEvent.click(within(section).getByRole('button', { name: 'Got paid in cash' }))
    expect(await within(section).findByText('Paid 25 Dec. Next due 24 Jan.')).toBeTruthy()
  })
})
