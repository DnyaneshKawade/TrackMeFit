// Where Ask gets its answers (spec T-244). In the app the split index is
// read from our web host, a few small files per question. Files stay in an
// LRU cache while the app is open, and the service worker keeps them for
// offline use. Tests use the full library in memory instead.

import { ask, buildFixer, buildIndex, queryWords, rank, toResult, type AskIndex, type AskResult } from '../engine/ask'
import { knowsWord, packView, unpackFile, wordFiles, type LoadedFile, type PackCard, type PackMeta, type TipCard } from '../engine/askPack'
import type { AskCard } from './types'
import { Lru } from './lru'

export interface AskSource {
  ask(question: string): Promise<AskResult>
  /** Cards that can be a weekly tip (T-265). */
  tips(): Promise<TipCard[]>
  /** Starts loading what every search needs, while the phone is idle. */
  warm(): void
}

type Fetch = (url: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>

/** Reads the split index from the web host, under base ("/ask/"). */
export function packSource(base = '/ask/', get: Fetch = (u) => fetch(u)): AskSource {
  let meta: Promise<PackMeta> | null = null
  let fix: ((w: string) => string | undefined) | null = null
  let tipList: Promise<TipCard[]> | null = null
  const postings = new Lru<number, Promise<LoadedFile>>(128)
  let vocab: Promise<Record<string, number>> | null = null
  const cardFiles = new Lru<number, Promise<PackCard[]>>(32)

  const load = async <T,>(url: string): Promise<T> => {
    const res = await get(url)
    if (!res.ok) throw new Error('Ask file did not load')
    return (await res.json()) as T
  }
  const loadMeta = () => {
    meta ??= load<PackMeta>(base + 'meta.json').catch((e) => {
      meta = null
      throw e
    })
    return meta
  }
  const cached = <T,>(lru: Lru<number, Promise<T>>, n: number, url: string) => {
    let p = lru.get(n)
    if (!p) {
      p = load<T>(url)
      // A failed file is tried again next time, not kept.
      p.catch(() => lru.set(n, undefined as unknown as Promise<T>))
      lru.set(n, p)
    }
    return p
  }
  // Each file is unpacked once, when it loads, into the ranker's triples.
  const postingFile = (m: PackMeta, n: number) => {
    let p = postings.get(n)
    if (!p) {
      p = load<Record<string, number[]>>(`${base}${m.v}/p${n}.json`).then((raw) => unpackFile(raw, m))
      p.catch(() => postings.set(n, undefined as unknown as Promise<LoadedFile>))
      postings.set(n, p)
    }
    return p
  }
  const cardFile = (m: PackMeta, n: number) => cached<PackCard[]>(cardFiles, n, `${base}${m.v}/c${n}.json`)

  /** Loads the cards for these numbers, a file at a time. */
  const cardsFor = async (m: PackMeta, nums: number[]) => {
    const files = [...new Set(nums.map((n) => Math.floor(n / m.cardsPer)))]
    const loaded = await Promise.all(files.map((f) => cardFile(m, f).then((cs) => [f, cs] as const)))
    const byFile = new Map(loaded)
    return (n: number) => byFile.get(Math.floor(n / m.cardsPer))![n % m.cardsPer]
  }

  return {
    warm() {
      // Skipped when the phone asks to save data.
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
      loadMeta()
        .then((m) => {
          if (saveData) return
          // Index files first, since every question needs some. Then the
          // starter cards, so they don't slow a question asked meanwhile.
          Promise.allSettled(m.hot.map((f) => postingFile(m, f))).then(() => {
            for (const f of m.hotCards ?? []) cardFile(m, f).catch(() => undefined)
          })
        })
        .catch(() => undefined)
    },
    tips() {
      tipList ??= loadMeta()
        .then((m) => load<TipCard[]>(`${base}${m.v}/tips.json`))
        .catch((e) => {
          tipList = null
          throw e
        })
      return tipList
    },
    ask: (question) => answer(question),
  }

  async function answer(question: string): Promise<AskResult> {
    {
      const m = await loadMeta()
      const filesFor = async (ws: string[]) => {
        const first = new Map(await Promise.all([...new Set(ws.map((w) => wordFiles(m, w)[0]))].map((f) => postingFile(m, f).then((p) => [f, p] as const))))
        // A word cut into parts needs its other files too (T-249).
        const rest = [...new Set(ws.filter((w) => knowsWord(m, first, w)).flatMap((w) => wordFiles(m, w).slice(1)))].filter((f) => !first.has(f))
        for (const [f, p] of await Promise.all(rest.map((f) => postingFile(m, f).then((p) => [f, p] as const)))) first.set(f, p)
        return first
      }
      // Words are first looked up as typed. Only when one is not in the
      // library does the app load the word list and build the typo fixer, so
      // a plain question stays fast on a slow phone (T-249).
      let qWords = queryWords(question, () => undefined)
      let loaded = await filesFor(qWords)
      if (qWords.some((w) => !knowsWord(m, loaded, w))) {
        vocab ??= load<Record<string, number>>(`${base}${m.v}/vocab.json`).catch((e) => {
          vocab = null
          throw e
        })
        fix ??= buildFixer(Object.entries(await vocab))
        qWords = queryWords(question, fix)
        loaded = await filesFor(qWords)
      }
      const r = rank(packView(m, loaded), question, qWords)
      const doctor = m.doctor
      const first = r.kind === 'hit' || r.kind === 'miss' ? r.top : r.kind === 'doctor' && doctor !== undefined ? [doctor] : []
      const at = await cardsFor(m, first)
      // Related cards come as their questions inside the top card, which is
      // all the "also ask" list shows. A loaded card is used whole.
      const titles = new Map(r.kind === 'hit' ? (at(r.top[0]).relatedTitles ?? []).map((t) => [t.id, t]) : [])
      const shown = new Map(first.map((n) => [at(n).id, at(n)]))
      const byId = (id: string): AskCard | undefined => {
        const card = shown.get(id)
        if (card) return card
        const t = titles.get(id)
        return t ? ({ id: t.id, topic: '', q: t.q, ask: [], answer: [], sure: 'good', sources: [], ...(t.hq ? { hi: { q: t.hq, answer: [] } } : {}) } as AskCard) : undefined
      }
      return toResult(r, at, byId)
    }
  }
}

/** The full library in memory: for tests, and the same answers as the pack. */
export function memorySource(cards: AskCard[], tipFilter: (c: AskCard[]) => AskCard[] = (c) => c): AskSource {
  let index: AskIndex | null = null
  return {
    warm() {},
    async tips() {
      return tipFilter(cards)
    },
    async ask(question) {
      index ??= buildIndex(cards)
      return ask(index, question)
    },
  }
}

let current: AskSource | null = null

/** The source the app uses. Tests set their own with setAskSource. */
export function askSource(): AskSource {
  return (current ??= packSource())
}

export function setAskSource(s: AskSource | null): void {
  current = s
}
