// @vitest-environment jsdom
// Spec T-269: the "balance a big day" card and its saved answer.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { BalanceCard } from './BalanceCard'
import { readBalance, readBalanceNo, saveBalance, saveBalanceNo } from './balanceStore'
import { balanceOffer } from '../engine/balance'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('balance card (T-269)', () => {
  it('4. shows kind words and changes nothing until the person says yes', () => {
    const onYes = vi.fn()
    const onNo = vi.fn()
    render(<BalanceCard offer={balanceOffer(2500, 1800, 1200)!} onYes={onYes} onNo={onNo} />)
    expect(screen.getByText('Yesterday was 700 calories over')).toBeTruthy()
    expect(onYes).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Yes, balance it' }))
    expect(onYes).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'No, carry on' }))
    expect(onNo).toHaveBeenCalledOnce()
  })

  it('5. the answer is kept per person on this phone', () => {
    saveBalance('a', { from: '2027-01-10', less: 250 })
    saveBalanceNo('b', '2027-01-10')
    expect(readBalance('a')).toEqual({ from: '2027-01-10', less: 250 })
    expect(readBalance('b')).toBeNull()
    expect(readBalanceNo('b')).toBe('2027-01-10')
    expect(readBalanceNo('a')).toBeNull()
  })
})
