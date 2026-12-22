// @vitest-environment jsdom
// Spec T-225: share a win as a picture.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { sharePicture, shareText, wrap } from './winCard'
import { ShareWin } from './ShareWin'
import { ALL_ON, setFeatures } from '../features'

vi.mock('./winCard', async (orig) => ({ ...(await orig<typeof import('./winCard')>()), drawWinCard: vi.fn(async () => new Blob(['png'], { type: 'image/png' })) }))

afterEach(() => {
  cleanup()
  setFeatures(ALL_ON)
  vi.unstubAllGlobals()
})

const card = { emoji: '📅', title: 'Full week', line: 'A new badge for me. Small steps add up.' }

describe('share a win (T-225)', () => {
  it('1. the text says the win in one short line', () => {
    expect(shareText(card)).toBe('📅 Full week! A new badge for me. Small steps add up.')
  })

  it('2. long lines wrap to fit the card', () => {
    expect(wrap('one two three four', 9, (s) => s.length)).toEqual(['one two', 'three', 'four'])
  })

  it('3. phones that can share files get the share sheet with the picture', async () => {
    const share = vi.fn(async () => {})
    const nav = { canShare: () => true, share } as unknown as Navigator
    expect(await sharePicture(new Blob(['x']), 'hi', nav)).toBe('shared')
    expect(share).toHaveBeenCalledWith({ files: [expect.any(File)], text: 'hi' })
  })

  it('4. other phones save the picture instead', async () => {
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:x', revokeObjectURL: () => {} })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    expect(await sharePicture(new Blob(['x']), 'hi', {} as Navigator)).toBe('saved')
    expect(click).toHaveBeenCalled()
    click.mockRestore()
  })

  it('5. closing the share sheet is not a problem', async () => {
    const nav = { canShare: () => true, share: async () => Promise.reject(new DOMException('no', 'AbortError')) } as unknown as Navigator
    expect(await sharePicture(new Blob(['x']), 'hi', nav)).toBe('closed')
  })

  it('6. the button shares, and hides while sharing is switched off', async () => {
    const share = vi.fn(async () => {})
    vi.stubGlobal('navigator', { ...navigator, canShare: () => true, share })
    render(<ShareWin card={card} />)
    fireEvent.click(screen.getByRole('button', { name: 'Share “Full week” as a picture' }))
    await waitFor(() => expect(share).toHaveBeenCalled())
    cleanup()
    setFeatures({ ...ALL_ON, 'share a workout': false })
    render(<ShareWin card={card} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
