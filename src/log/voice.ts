// Speak to log (spec T-194): the phone's own voice typing, turned into the
// text of the food search. No library and no server of ours. The phone's
// maker may hear the audio, so the screen says so before the first use.

/** Starts listening once. Calls onText with what was heard, then onEnd. */
export type Listen = (h: { onText: (text: string) => void; onEnd: () => void; onError: (why: 'denied' | 'other') => void }) => { stop: () => void }

interface Recognition {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  processLocally?: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
  start(): void
  stop(): void
}

type RecognitionClass = new () => Recognition

function recognitionClass(): RecognitionClass | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/** The phone's voice typing, or null when this browser has none. */
export function phoneListen(): Listen | null {
  const R = recognitionClass()
  if (!R) return null
  return ({ onText, onEnd, onError }) => {
    const r = new R()
    // Indian English understands Hinglish food names best.
    r.lang = 'en-IN'
    r.interimResults = false
    r.maxAlternatives = 1
    r.continuous = false
    r.onresult = (e) => {
      const said = Array.from(e.results)
        .map((x) => x[0]?.transcript ?? '')
        .join(' ')
        .trim()
      if (said) onText(said)
    }
    r.onerror = (e) => onError(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : 'other')
    r.onend = onEnd
    r.start()
    return { stop: () => r.stop() }
  }
}

const SEEN_KEY = 'tmf-voice-note-seen'

/** Whether the person has seen the note about who hears the audio. */
export function voiceNoteSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markVoiceNoteSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1')
  } catch {
    // Private mode: the note shows again next time, which is fine.
  }
}
