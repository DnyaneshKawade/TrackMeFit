// Share a win as a picture (spec T-225). A square card with one emoji, the
// win and the app's name, drawn on a canvas and sent to the phone's share
// sheet, such as WhatsApp or Instagram. Nothing about food or weight is on it.

export interface WinCard {
  emoji: string
  /** Big line, like "Full week". */
  title: string
  /** Small line, like "I logged food every day this week." */
  line: string
}

export const CARD_SIZE = 1080
export const APP_LINE = 'Track Me Fit · free diet and gym app'

/** Text to send with the picture. */
export function shareText(c: WinCard): string {
  return `${c.emoji} ${c.title}! ${c.line}`
}

/** Splits text into lines that fit a width, measured by `width`. */
export function wrap(text: string, max: number, width: (s: string) => number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word
    if (line && width(next) > max) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

/** Draws the card. Colours come from the page, so the card matches the app. */
export async function drawWinCard(c: WinCard, doc: Document = document): Promise<Blob> {
  const canvas = doc.createElement('canvas')
  canvas.width = CARD_SIZE
  canvas.height = CARD_SIZE
  const g = canvas.getContext('2d')
  if (!g) throw new Error('no canvas')
  const css = getComputedStyle(doc.documentElement)
  const colour = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  const brand = colour('--p', '#1f5fad')
  const tint = colour('--tint', '#e6eef8')
  const ink = colour('--ink', '#14213d')
  g.fillStyle = tint
  g.fillRect(0, 0, CARD_SIZE, CARD_SIZE)
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.roundRect(80, 80, CARD_SIZE - 160, CARD_SIZE - 160, 56)
  g.fill()
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '220px sans-serif'
  g.fillText(c.emoji, CARD_SIZE / 2, 330)
  g.fillStyle = ink
  g.font = `700 88px "DM Sans Variable", sans-serif`
  wrap(c.title, 780, (s) => g.measureText(s).width).forEach((l, i) => g.fillText(l, CARD_SIZE / 2, 560 + i * 100))
  g.font = `48px "DM Sans Variable", sans-serif`
  g.fillStyle = ink
  wrap(c.line, 760, (s) => g.measureText(s).width).forEach((l, i) => g.fillText(l, CARD_SIZE / 2, 720 + i * 64))
  g.fillStyle = brand
  g.font = `600 40px "DM Sans Variable", sans-serif`
  g.fillText(APP_LINE, CARD_SIZE / 2, CARD_SIZE - 150)
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('no picture'))), 'image/png'))
}

export type ShareResult = 'shared' | 'saved' | 'closed'

/** Sends the picture to the share sheet, or saves it when sharing files isn't possible. */
export async function sharePicture(blob: Blob, text: string, nav: Navigator = navigator, doc: Document = document): Promise<ShareResult> {
  const file = new File([blob], 'track-me-fit-win.png', { type: 'image/png' })
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text })
      return 'shared'
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'closed'
    }
  }
  const url = URL.createObjectURL(blob)
  const a = doc.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'saved'
}
