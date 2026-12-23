// Food search tuned for Indian names: matches names, aliases (Hinglish,
// regional, English) and brands, ignoring case, accents and punctuation.

import type { Food, FoodSource } from './types'

export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

interface Entry {
  food: Food
  name: string
  aliases: string[]
  words: string[]
}

export interface SearchIndex {
  entries: Entry[]
  /** Constant-time lookup by id; the first entry with an id wins. */
  byId: Map<string, Food>
  /** Constant-time lookup by pack barcode (T-018c); the first food wins. */
  byBarcode: Map<string, Food>
  /** Every distinct word, for spotting typos (T-054e). */
  vocab: string[]
}

const indexOf = (entries: Entry[]): SearchIndex => {
  const byId = new Map<string, Food>()
  const byBarcode = new Map<string, Food>()
  const vocab = new Set<string>()
  for (const e of entries) {
    if (!byId.has(e.food.id)) byId.set(e.food.id, e.food)
    if (e.food.barcode && !byBarcode.has(e.food.barcode)) byBarcode.set(e.food.barcode, e.food)
    for (const w of e.words) vocab.add(w)
  }
  return { entries, byId, byBarcode, vocab: [...vocab] }
}

export function createSearchIndex(foods: Food[]): SearchIndex {
  return indexOf(
    foods.map((food) => {
      const name = normalize(food.name)
      const aliases = (food.aliases ?? []).map(normalize).filter(Boolean)
      const words = [name, ...aliases, normalize(food.brand ?? '')].join(' ').split(' ').filter(Boolean)
      return { food, name, aliases, words }
    }),
  )
}

// Home-cooked dishes first, then raw ingredients, then packaged products.
const SOURCE_RANK: Partial<Record<FoodSource, number>> = { user: 0, trackMeFit: 1, usda: 2, openFoodFacts: 3 }

const startsWithWord = (s: string, q: string) => s === q || s.startsWith(q + ' ')
const hasWord = (s: string, q: string) => (' ' + s + ' ').includes(' ' + q + ' ')

// Whole-word matches beat partial ones, so "dal" ranks "Dal makhani" and
// "Moong dal" above "Dalgona coffee". A regional name counts the same as the
// name when it matches exactly, so "dahi" finds our curd before packaged
// products called "Dahi". For a word at the start or inside, the name beats
// an alias, so "roti" ranks "Roti with ghee" above "2 roti + dal" (T-241).
function score(e: Entry, q: string, tokens: string[]): number {
  if (e.name === q || e.aliases.includes(q)) return 100
  if (startsWithWord(e.name, q)) return 82
  if (e.aliases.some((a) => startsWithWord(a, q))) return 78
  if (hasWord(e.name, q)) return 67
  if (e.aliases.some((a) => hasWord(a, q))) return 63
  if (tokens.every((t) => e.words.includes(t))) return 60
  if (e.name.startsWith(q) || e.aliases.some((a) => a.startsWith(q))) return 50
  if (tokens.every((t) => e.words.some((w) => w.startsWith(t)))) return 40
  return 0
}

/** 0 for a food with household amounts (1 roti, 1 katori), else 1. Among
 * equal matches it comes first, since it is easier to log (T-241). */
const noAmount = (e: Entry) => (e.food.portions.length ? 0 : 1)

// Typos allowed in one word: none under 4 letters, 1 up to 6, then 2.
const typosAllowed = (n: number) => (n < 4 ? 0 : n < 7 ? 1 : 2)

/** Letters to add, drop or change to turn a into b, or -1 when over max. */
export function editsWithin(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return -1
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (row[j] < best) best = row[j]
    }
    if (best > max) return -1
    prev = row
  }
  return prev[b.length] <= max ? prev[b.length] : -1
}

/** For each typed word, the known words it could mean and how many typos
 * apart they are. Each known word is checked once per search, not per food. */
function closeWords(vocab: string[], tokens: string[]): Map<string, number>[] {
  return tokens.map((t) => {
    const max = typosAllowed(t.length)
    const near = new Map<string, number>()
    for (const w of vocab) {
      if (w.startsWith(t)) near.set(w, 0)
      else if (max) {
        const d = editsWithin(t, w, max)
        if (d >= 0) near.set(w, d)
      }
    }
    return near
  })
}

/** Total typos for a food where every typed word is close to one of its
 * words, and the words it meant; null when a typed word has no match. */
function typoMatch(e: Entry, near: Map<string, number>[]): { typos: number; meant: string[] } | null {
  let typos = 0
  const meant: string[] = []
  for (const words of near) {
    let best = -1
    let word = ''
    for (const w of e.words) {
      const d = words.get(w)
      if (d !== undefined && (best < 0 || d < best)) [best, word] = [d, w]
    }
    if (best < 0) return null
    typos += best
    meant.push(word)
  }
  return { typos, meant }
}

/** Best matches first. Ties go to foods with household amounts, then our own
 * dishes, then shorter names, then id
 * (the same order as search_foods in the database, T-038). Close spellings
 * come last; `typos: false` leaves them out. */
export function searchFoods(index: SearchIndex, query: string, limit = 30, typos = true): Food[] {
  const q = normalize(query)
  if (!q) return []
  const tokens = q.split(' ')
  const hits: { e: Entry; s: number; typos: number; fit: number }[] = []
  let near: Map<string, number>[] | null = null
  for (const e of index.entries) {
    const s = score(e, q, tokens)
    if (s) {
      hits.push({ e, s, typos: 0, fit: 0 })
      continue
    }
    if (!typos) continue
    // A close spelling ranks last, fewest typos first, like the database.
    // Then it ranks as the words it meant would, so "chiken curry" puts
    // "Chicken curry" above dishes that only mention curry.
    near ??= closeWords(index.vocab, tokens)
    const m = typoMatch(e, near)
    if (m && m.typos > 0) hits.push({ e, s: 20, typos: m.typos, fit: score(e, m.meant.join(' '), m.meant) })
  }
  hits.sort(
    (a, b) =>
      b.s - a.s ||
      noAmount(a.e) - noAmount(b.e) ||
      a.typos - b.typos ||
      b.fit - a.fit ||
      (SOURCE_RANK[a.e.food.source] ?? 9) - (SOURCE_RANK[b.e.food.source] ?? 9) ||
      a.e.name.length - b.e.name.length ||
      (a.e.food.id < b.e.food.id ? -1 : a.e.food.id > b.e.food.id ? 1 : 0),
  )
  return hits.slice(0, limit).map((h) => h.e.food)
}

/** The index with extra foods (the person's own) added in front. */
export function withFoods(index: SearchIndex, foods: Food[]): SearchIndex {
  if (!foods.length) return index
  const ids = new Set(foods.map((f) => f.id))
  return indexOf([...createSearchIndex(foods).entries, ...index.entries.filter((e) => !ids.has(e.food.id))])
}

/** A food by id, for re-opening recent foods. */
export const findFood = (index: SearchIndex, id: string): Food | undefined => index.byId.get(id)

/** Raw foods first, keeping each group in search order: a recipe is weighed
 * raw, so "toor dal" offers dry toor dal before a dal packet (T-054f). */
export const rawFirst = (foods: Food[]): Food[] => [...foods.filter((f) => f.state === 'raw'), ...foods.filter((f) => f.state !== 'raw')]
