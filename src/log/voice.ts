// Speak to log (spec T-194): the phone's own voice typing, turned into the
// text of the food search. No library and no server of ours. The phone's
// maker may hear the audio, so the screen says so before the first use.

/** Why voice typing stopped early: the microphone is blocked, nothing was
 * heard, or this phone or app cannot do it (T-240). */
export type ListenError = 'denied' | 'noSpeech' | 'unavailable' | 'other'

/** Starts listening once. Calls onText with the words so far, as they come,
 * then onEnd. */
export type Listen = (h: { onText: (text: string) => void; onEnd: () => void; onError: (why: ListenError) => void }) => { stop: () => void }

/** Turns the browser's error names into ours. iPhone apps added to the home
 * screen say "service-not-allowed": voice typing is off there, not the mic. */
export function errorKind(error: string): ListenError {
  if (error === 'not-allowed') return 'denied'
  if (error === 'no-speech' || error === 'aborted') return 'noSpeech'
  if (error === 'service-not-allowed' || error === 'language-not-supported' || error === 'network' || error === 'audio-capture') return 'unavailable'
  return 'other'
}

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
    // Words show while the person speaks, like WhatsApp.
    r.interimResults = true
    r.maxAlternatives = 1
    r.continuous = false
    r.onresult = (e) => {
      const said = Array.from(e.results)
        .map((x) => x[0]?.transcript ?? '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (said) onText(said)
    }
    let failed = false
    r.onerror = (e) => {
      failed = true
      onError(errorKind(e.error))
    }
    r.onend = () => {
      if (!failed) onEnd()
    }
    try {
      r.start()
    } catch {
      failed = true
      onError('unavailable')
    }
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
