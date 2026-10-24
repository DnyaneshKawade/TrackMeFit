// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SecondStepGate, type TwoStepProps } from './SecondStep'
import { TwoStepSection } from '../account/TwoStep'
import type { AuthService, SecondStepState } from './types'

afterEach(cleanup)

const type = (code: string) => fireEvent.change(screen.getByLabelText('6-digit code'), { target: { value: code } })

function fakeAuth(state: SecondStepState) {
  const verify = vi.fn<(code: string) => Promise<void>>(async (code) => {
    if (code.replace(/\D/g, '') !== '123456') throw new Error('Invalid TOTP code entered')
  })
  const auth = {
    secondStep: async () => state,
    verifySecondStep: verify,
    onChange: () => () => {},
    signOut: vi.fn(async () => {}),
  } as unknown as AuthService
  return { auth, verify }
}

describe('code screen after signing in (T-102)', () => {
  it('1. a sign-in that needs the code shows the code screen first, then the app', async () => {
    const { auth, verify } = fakeAuth('needs code')
    render(<SecondStepGate auth={auth}><p>The app</p></SecondStepGate>)
    expect(await screen.findByRole('heading', { name: 'Enter your code' })).toBeTruthy()
    expect(screen.queryByText('The app')).toBeNull()
    type('111111')
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByText('This code is wrong. Type the newest code from your app.')).toBeTruthy()
    type('123 456')
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByText('The app')).toBeTruthy()
    expect(verify).toHaveBeenLastCalledWith('123 456')
  })

  it('2. without two-step sign-in, or once the code is used, the app opens at once', async () => {
    for (const state of ['off', 'on'] as const) {
      render(<SecondStepGate auth={fakeAuth(state).auth}><p>The app</p></SecondStepGate>)
      expect(await screen.findByText('The app')).toBeTruthy()
      cleanup()
    }
  })
})

describe('two-step switch on the Account page (T-102)', () => {
  const service = (start: SecondStepState) => {
    const svc = {
      state: vi.fn(async () => start),
      setUp: vi.fn(async () => ({ factorId: 'f1', qr: 'data:image/svg+xml;base64,AAA', secret: 'JBSWY3DP' })),
      verify: vi.fn<(code: string, factorId?: string) => Promise<void>>(async () => {}),
      turnOff: vi.fn<(code: string) => Promise<void>>(async () => {}),
    } satisfies TwoStepProps
    return svc
  }

  it('3. turning it on shows the picture and key, and needs a code', async () => {
    const svc = service('off')
    render(<TwoStepSection twoStep={svc} />)
    expect(await screen.findByRole('heading', { name: 'Two-step sign-in: Off' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Turn on two-step sign-in' }))
    expect(await screen.findByAltText('Picture to scan with your code app')).toBeTruthy()
    expect(screen.getByText('JBSWY3DP')).toBeTruthy()
    type('654321')
    fireEvent.click(screen.getByRole('button', { name: 'Turn on' }))
    expect(await screen.findByRole('heading', { name: 'Two-step sign-in: On' })).toBeTruthy()
    expect(svc.verify).toHaveBeenCalledWith('654321', 'f1')
    expect(screen.getByRole('status').textContent).toBe('Two-step sign-in is on. Keep your code app safe.')
  })

  it('4. turning it off needs a code too', async () => {
    const svc = service('on')
    render(<TwoStepSection twoStep={svc} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Turn off' }))
    expect(screen.getByRole('button', { name: 'Turn off' }).hasAttribute('disabled')).toBe(true)
    type('222333')
    fireEvent.click(screen.getByRole('button', { name: 'Turn off' }))
    await waitFor(() => expect(svc.turnOff).toHaveBeenCalledWith('222333'))
    expect(await screen.findByRole('heading', { name: 'Two-step sign-in: Off' })).toBeTruthy()
  })
})
