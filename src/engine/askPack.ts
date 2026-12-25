// The split Ask index (spec T-244). The library is cut into small files on
// our own web host, so the app download stays the same size however many
// cards there are, and no server has to run a search. A question loads only
// the index parts for its own words and the cards it shows. Pure, no I/O:
// the loader in src/ask/askSource.ts fetches the files.

import type { AskCard } from '../ask/types'
import { buildIndex, words, type AskView } from './ask'

/** The small file every search reads first. */
export interface PackMeta {
  /** Changes whenever any card changes, so old files are never mixed in. */
  v: string
  askDocs: number
  docCount: number
  /** Length factors by doc length, for phrasings and for answers. A posting
   * file stores a doc's length, which is shorter to write. */
  normAsk: number[]
  normAnswer: number[]
  /** How many posting files there are. A word's file is shardOf(word). */
  shards: number
  /** Cards per card file. Card n is in file floor(n / cardsPer). */
  cardsPer: number
  /** The see-a-doctor card's number, for health warnings. Card ids are not
   * listed here: they made this first file grow with every card (T-249). */
  doctor?: number
  /** How many words the library has. The words themselves, with how many
   * phrasings hold each, are in vocab.json, read only by the typo fixer. Each
   * posting file holds its own words' counts, so this file stays small (T-249). */
  words: number
  /** Posting files to load ahead while the phone is idle, most used words
   * first, within a small data budget. Then most questions need only their
   * card file from the web host. */
  hot: number[]
  /** Card files to load ahead: the first cards written, which answer the
   * most common questions. This is the offline starter pack. */
  hotCards: number[]
  /** Words whose list is cut into parts, and how many (T-249). Part k of a
   * word sits in shardOf(partKey(word, k)). Other words have one part. */
  parts?: Record<string, number>
}

/** A related card's question, in both languages, for the "also ask" list. */
export interface RelatedTitle {
  id: string
  q: string
  hq?: string
}

/** A card as the split index stores it. */
export type PackCard = AskCard & { relatedTitles?: RelatedTitle[] }

/** A weekly tip's fields, kept in their own small file (T-265). */
export type TipCard = Pick<AskCard, 'id' | 'topic' | 'q' | 'answer' | 'doctor'>

export interface Pack {
  meta: PackMeta
  /** File number -> word -> [phrasings holding the word, ...packed posting
   * triples (see packList)]. Parts after the first hold 0 as the count. */
  postings: Record<string, number[]>[]
  /** Word -> phrasings holding it, for the typo fixer only. */
  vocab: Record<string, number>
  /** File number -> cards. */
  cards: PackCard[][]
  tips: TipCard[]
}

/** Posting triples per file, about. Small files load fast on a slow phone. */
const TRIPLES_PER_FILE = 1500
export const CARDS_PER_FILE = 10
/** Raw text loaded ahead of time, about 120 KB once zipped. */
const HOT_BUDGET = 800_000
/** Words asked most, preloaded with all their parts first (T-250). */
const TOP_WORDS = 40
/** Raw card text loaded ahead of time, about 40 KB once zipped: some 60
 * cards. */
const HOT_CARD_BUDGET = 150_000
/** At most this many weekly tips: ten years of weeks. */
const MAX_TIPS = 520

/** Packs a word's posting triples small: the gap since the last doc, the
 * gap since the last card, and the doc's length (minus for an answer). Small
 * numbers take fewer characters and zip better. */
export function packList(list: readonly number[], docLen: Int32Array): number[] {
  const out: number[] = []
  let doc = 0
  let card = 0
  for (let i = 0; i < list.length; i += 3) {
    const d = list[i]
    const c = list[i + 1] < 0 ? -list[i + 1] - 1 : list[i + 1]
    out.push(d - doc, c - card, docLen[d])
    doc = d
    card = c
  }
  return out
}

/** Unpacks packList's numbers back into the ranker's triples. */
export function unpackList(packed: readonly number[], meta: Pick<PackMeta, 'normAsk' | 'normAnswer'>): number[] {
  const out: number[] = []
  let doc = 0
  let card = 0
  for (let i = 0; i < packed.length; i += 3) {
    doc += packed[i]
    card += packed[i + 1]
    const len = packed[i + 2]
    out.push(doc, len < 0 ? -card - 1 : card, len < 0 ? meta.normAnswer[-len] : meta.normAsk[len])
  }
  return out
}

/** Triples in one part of a word's list. A very common word, like
 * "calories", is cut into parts so no file grows too big (T-249). */
const TRIPLES_PER_PART = 2000

/** The posting key of part k of a word. Part 0 is the word itself. */
export const partKey = (word: string, k: number): string => (k ? `${word}#${k}` : word)

/** Every posting file a word's parts are in. */
export function wordFiles(meta: Pick<PackMeta, 'shards' | 'parts'>, word: string): number[] {
  const n = meta.parts?.[word] ?? 1
  return Array.from({ length: n }, (_, k) => shardOf(partKey(word, k), meta.shards))
}

/** Which posting file holds a word. FNV-1a, so the app and the build agree. */
export function shardOf(word: string, shards: number): number {
  let h = 2166136261
  for (let i = 0; i < word.length; i++) h = Math.imul(h ^ word.charCodeAt(i), 16777619)
  return (h >>> 0) % shards
}

/** A short fingerprint of the whole library. */
function fingerprint(text: string): string {
  let a = 2166136261
  let b = 5381
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 16777619)
    b = (Math.imul(b, 33) ^ c) >>> 0
  }
  return (a >>> 0).toString(36) + b.toString(36)
}

/** Builds every file of the split index from the cards. */
export function buildPack(cards: AskCard[], tipFilter: (c: AskCard[]) => AskCard[] = (c) => c): Pack {
  const index = buildIndex(cards)
  let triples = 0
  for (const list of index.lists.values()) triples += list.length / 3
  // A power of two, so files stay about the same size as the library grows.
  let shards = 8
  while (triples / shards > TRIPLES_PER_FILE) shards *= 2
  const postings: Record<string, number[]>[] = Array.from({ length: shards }, () => ({}))
  const parts: Record<string, number> = {}
  for (const [w, list] of index.lists) {
    const n = Math.ceil(list.length / 3 / TRIPLES_PER_PART)
    if (n > 1) parts[w] = n
    for (let k = 0; k < n; k++) {
      const key = partKey(w, k)
      const held = k ? 0 : (index.askHolding.get(w) ?? 0)
      postings[shardOf(key, shards)][key] = [held, ...packList(list.slice(k * 3 * TRIPLES_PER_PART, (k + 1) * 3 * TRIPLES_PER_PART), index.docLen)]
    }
  }
  let maxAsk = 0
  let maxAnswer = 0
  for (const l of index.docLen) {
    if (l < 0) maxAnswer = Math.max(maxAnswer, -l)
    else maxAsk = Math.max(maxAsk, l)
  }
  const normAsk = Array.from({ length: maxAsk + 1 }, (_, n) => index.normOf(n, false))
  const normAnswer = Array.from({ length: maxAnswer + 1 }, (_, n) => index.normOf(n, true))
  // Each card carries the questions of its related cards, so an answer needs
  // one round of card files, not two. The other ways of asking are only for
  // search, which the posting files cover, so card files leave them out.
  const byId = new Map(cards.map((c) => [c.id, c]))
  const withTitles = cards.map((c): PackCard => {
    const rel = (c.related ?? []).map((id) => byId.get(id)).filter((r): r is AskCard => !!r)
    const lean = { ...c, ask: [] }
    return rel.length ? { ...lean, relatedTitles: rel.map((r) => ({ id: r.id, q: r.q, ...(r.hi ? { hq: r.hi.q } : {}) })) } : lean
  })
  const cardFiles: PackCard[][] = []
  for (let i = 0; i < cards.length; i += CARDS_PER_FILE) cardFiles.push(withTitles.slice(i, i + CARDS_PER_FILE))
  const pool = tipFilter(cards)
  const step = Math.max(1, pool.length / MAX_TIPS)
  const tips: TipCard[] = []
  for (let i = 0; i < pool.length && tips.length < MAX_TIPS; i += step) {
    const c = pool[Math.floor(i)]
    tips.push({ id: c.id, topic: c.topic, q: c.q, answer: c.answer.slice(0, 1), ...(c.doctor ? { doctor: c.doctor } : {}) })
  }
  const vocab: Record<string, number> = {}
  for (const [w, n] of index.askHolding) vocab[w] = n
  // Files whose words people ask about most go first, while they fit. Words
  // count from everyday cards only: thousands of dish cards would otherwise
  // fill the preload with dish words (T-249).
  const everyday = new Map<string, number>()
  for (const c of cards) {
    if (c.answerSearched === false) continue
    for (const q of [c.q, ...c.ask]) for (const w of new Set(words(q))) everyday.set(w, (everyday.get(w) ?? 0) + 1)
  }
  const use = postings.map((p, i) => ({ i, size: JSON.stringify(p).length, ask: Object.keys(p).reduce((n, w) => n + (everyday.get(w.replace(/#\d+$/, '')) ?? 0), 0) }))
  use.sort((a, b) => b.ask / b.size - a.ask / a.size || a.i - b.i)
  const hot: number[] = []
  const inHot = new Set<number>()
  let spent = 0
  const take = (i: number, size: number) => {
    if (inHot.has(i) || spent + size > HOT_BUDGET) return
    hot.push(i)
    inHot.add(i)
    spent += size
  }
  // The most asked words come first with all their parts, so a split word
  // never waits on a late part. Then files by asks per byte.
  const sizeOf = new Map(use.map((f) => [f.i, f.size]))
  const top = [...everyday].sort((a, b) => b[1] - a[1]).slice(0, TOP_WORDS)
  for (const [w] of top) for (const f of wordFiles({ shards, parts }, w)) take(f, sizeOf.get(f) ?? 0)
  for (const f of use) take(f.i, f.size)
  const meta: Omit<PackMeta, 'v'> = {
    askDocs: index.askDocs,
    docCount: index.docCount,
    normAsk,
    normAnswer,
    shards,
    cardsPer: CARDS_PER_FILE,
    ...(byId.has('safety-see-doctor') ? { doctor: cards.findIndex((c) => c.id === 'safety-see-doctor') } : {}),
    words: Object.keys(vocab).length,
    hot,
    hotCards: [] as number[],
    ...(Object.keys(parts).length ? { parts } : {}),
  }
  let cardSpent = 0
  for (let i = 0; i < cardFiles.length; i++) {
    cardSpent += JSON.stringify(cardFiles[i]).length
    if (cardSpent > HOT_CARD_BUDGET) break
    meta.hotCards.push(i)
  }
  return { meta: { v: fingerprint(JSON.stringify(cards)), ...meta }, postings, vocab, cards: cardFiles, tips }
}

/** A posting file once loaded: each word's triples, and how many phrasings
 * hold the word. */
export interface LoadedFile {
  lists: Record<string, number[]>
  held: Record<string, number>
}

/** Unpacks one posting file as it comes from the web host. */
export function unpackFile(raw: Record<string, number[]>, meta: Pick<PackMeta, 'normAsk' | 'normAnswer'>): LoadedFile {
  const lists: Record<string, number[]> = {}
  const held: Record<string, number> = {}
  for (const w in raw) {
    held[w] = raw[w][0]
    lists[w] = unpackList(raw[w].slice(1), meta)
  }
  return { lists, held }
}

/** True when the word's first file is loaded and the library has the word. */
export function knowsWord(meta: Pick<PackMeta, 'shards'>, loaded: ReadonlyMap<number, LoadedFile>, w: string): boolean {
  return Object.prototype.hasOwnProperty.call(loaded.get(shardOf(w, meta.shards))?.held ?? {}, w)
}

/** The ranker's view over the posting files loaded so far. A word whose
 * file is not loaded counts as unused, so the loader must load first. */
export function packView(meta: PackMeta, loaded: ReadonlyMap<number, LoadedFile>): AskView {
  return {
    askDocs: meta.askDocs,
    docCount: meta.docCount,
    holding: (w) => (knowsWord(meta, loaded, w) ? loaded.get(shardOf(w, meta.shards))!.held[w] : undefined),
    postings: (w) => {
      if (!knowsWord(meta, loaded, w)) return undefined
      const n = meta.parts?.[w] ?? 1
      if (n === 1) return loaded.get(shardOf(w, meta.shards))!.lists[w]
      const all: number[] = []
      for (let k = 0; k < n; k++) {
        const key = partKey(w, k)
        const part = loaded.get(shardOf(key, meta.shards))?.lists[key]
        if (!part) return undefined
        for (const x of part) all.push(x)
      }
      return all
    },
  }
}
