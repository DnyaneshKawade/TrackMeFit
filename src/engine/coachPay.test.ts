import { describe, expect, it } from 'vitest'
import { checkPay, payState, rupees, upiLink } from './coachPay'

// Spec T-142: coach payments by UPI.

describe('coach pay engine (T-142)', () => {
  it('4. builds the UPI link and checks the settings', () => {
    expect(upiLink({ upiId: 'coachk@okaxis', monthlyFee: 2000 }, 'Coach K')).toBe('upi://pay?pa=coachk%40okaxis&pn=Coach+K&am=2000&cu=INR&tn=Coaching+fee')
    expect(checkPay('coachk@okaxis', 2000)).toBeNull()
    expect(checkPay('coachk', 2000)).toBe('Check your UPI ID. It looks like name@bank.')
    expect(checkPay('coachk@okaxis', 0)).toBe('Enter a fee from ₹1 to ₹1,00,000.')
    expect(rupees(150000)).toBe('₹1,50,000')
  })
  it('5. says when the next fee is due, 30 days after the last one', () => {
    expect(payState([], '2026-12-25')).toEqual({ due: true, text: 'No payment yet.' })
    expect(payState([{ id: 'a', amount: 2000, paidOn: '2026-12-10', status: 'confirmed' }], '2026-12-25')).toEqual({ due: false, text: 'Paid 10 Dec. Next due 9 Jan.' })
    expect(payState([{ id: 'a', amount: 2000, paidOn: '2026-11-10', status: 'confirmed' }], '2026-12-25').due).toBe(true)
    expect(payState([{ id: 'a', amount: 2000, paidOn: '2026-12-20', status: 'claimed' }], '2026-12-25').text).toBe('Paid 20 Dec. Next due 19 Jan. Waiting for the coach to check.')
  })
})
