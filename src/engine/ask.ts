// Ask matcher (spec T-242). Finds the best card in our own library for a
// question typed in everyday English or Hinglish. No AI and no I/O: the
// question is cleaned, Hinglish words become English, and cards are ranked
// with BM25 over an inverted index built once. Every result says why.

import type { AskCard } from '../ask/types'

/** Hinglish and hard words people type, mapped to the words cards use. */
const WORD_MAP: Record<string, string> = {
  vajan: 'weight', wajan: 'weight', vazan: 'weight', wazan: 'weight', weigh: 'weight',
  motapa: 'fat', charbi: 'fat', charbee: 'fat', mota: 'fat', moti: 'fat', chubby: 'fat',
  pet: 'belly', tummy: 'belly', tond: 'belly', stomach: 'belly', abdomen: 'belly',
  kam: 'lose', ghatana: 'lose', ghataye: 'lose', ghatao: 'lose', reduce: 'lose', burn: 'lose', cut: 'lose',
  badhana: 'gain', badhaye: 'gain', badhao: 'gain', badhe: 'gain', increase: 'gain', bulk: 'gain',
  patla: 'thin', patli: 'thin', skinny: 'thin', dubla: 'thin', underweight: 'thin',
  khana: 'eat', khaye: 'eat', khau: 'eat', khaun: 'eat', khaana: 'eat', khaa: 'eat', consume: 'eat', diet: 'eat',
  bhookh: 'hungry', bhook: 'hungry', bhukh: 'hungry', hunger: 'hungry',
  neend: 'sleep', nind: 'sleep', sona: 'sleep', soye: 'sleep',
  paani: 'water', pani: 'water', jal: 'water',
  dard: 'pain', dukhna: 'pain', hurt: 'pain', hurts: 'pain', ache: 'pain', aching: 'pain', sore: 'pain', soreness: 'pain',
  ghutna: 'knee', ghutne: 'knee', knees: 'knee', kamar: 'back', peeth: 'back', kandha: 'shoulder', kandhe: 'shoulder',
  kasrat: 'exercise', vyayam: 'exercise', workout: 'exercise', workouts: 'exercise', training: 'exercise', gym: 'exercise',
  maans: 'muscle', peshi: 'muscle', muscles: 'muscle', body: 'muscle',
  chawal: 'rice', chaawal: 'rice', doodh: 'milk', dudh: 'milk', anda: 'egg', ande: 'egg', anday: 'egg',
  daal: 'dal', dhal: 'dal', chapati: 'roti', chapatti: 'roti', phulka: 'roti', fulka: 'roti',
  cheeni: 'sugar', chini: 'sugar', meetha: 'sweet', mithai: 'sweet', sweets: 'sweet',
  chalna: 'walk', chalo: 'walk', walking: 'walk', daudna: 'run', running: 'run', jogging: 'run',
  subah: 'morning', raat: 'night', shaam: 'evening',
  kitna: 'much', kitni: 'much', kitne: 'much', kab: 'when', kyu: 'why', kyun: 'why', kyon: 'why', kaise: 'how', kese: 'how',
  fayda: 'good', faida: 'good', accha: 'good', acha: 'good', achha: 'good', healthy: 'good', benefit: 'good',
  nuksan: 'bad', nuksaan: 'bad', bura: 'bad', harmful: 'bad', unhealthy: 'bad',
  metabolism: 'burn slow', metabolic: 'burn slow', calorie: 'calories', kcal: 'calories', cal: 'calories',
  deficit: 'less', surplus: 'extra', maintenance: 'burn', tdee: 'burn',
  protien: 'protein', proteen: 'protein', protin: 'protein',
  aalas: 'lazy', aalsi: 'lazy', motivation: 'lazy', motivated: 'lazy', unmotivated: 'lazy',
  roz: 'daily', rozana: 'daily', everyday: 'daily', din: 'day', hafta: 'week', mahina: 'month',
  pina: 'drink', peena: 'drink', piye: 'drink', piyo: 'drink', piyu: 'drink', drinking: 'drink',
  nahi: 'not', nhi: 'not', nahin: 'not', na: 'not', mat: 'not', dont: 'not', cant: 'not', cannot: 'not', no: 'not',
  losing: 'lose', lost: 'lose', loss: 'lose', gaining: 'gain', gained: 'gain',
  plateau: 'stuck', ruka: 'stuck', ruk: 'stuck', stalled: 'stuck', stall: 'stuck',
}

/** Small words that carry no meaning for matching, in English and Hinglish. */
const STOP = new Set(
  [
    'a|an|the|is|am|are|was|were|be|been|to|of|in|on|at|for|and|or|but|if|so|do|does|did|can|could',
    'should|would|will|i|me|my|mine|we|our|you|your|it|its|this|that|these|those|there|here|what',
    'which|who|whom|with|from|by|about|hai|hain|ho|hu|hoon|tha|thi|the|ka|ki|ke|ko|se|me|mein|mai',
    'main|par|pe|aur|ya|bhi|to|toh|mera|meri|mere|mujhe|hum|tum|aap|kya|koi|karna|karu|karun|kare|karein|karo|kar|raha',
    'rahi|rahe|hota|hoti|hote|hona|chahiye|sakta|sakti|sakte|jaye|jata|jati|please|pls|plz|tell|bataiye',
    'batao|bata|sir|mam|ji|just|really|very|more|per|than',
    'karen|karta|karti|karte|karenge|karega|karegi|karke|kiya|kiye|hoga|hogi|hoge|rakhe|rakhna|lagta|lagti|lagte',
  ].join('|').split('|'),
)

/** Words that show a question is in Hinglish (T-247). Only ones that are not English words. */
const HINGLISH = new Set(
  [
    'hai|hain|kya|kaise|kese|kitna|kitni|kitne|chahiye|nahi|nhi|nahin|karna|kare|karu|karun|karein|mera|meri|mere',
    'mujhe|kyu|kyun|kyon|kab|raha|rahi|rahe|hota|hoti|hona|sakta|sakti|sakte|aur|bhi|ka|ki|ke|ko|se|mein|hu|hoon',
    'vajan|wajan|vazan|wazan|charbi|motapa|khana|khaye|khaana|neend|paani|pani|dard|ghutne|kamar|roz|subah|raat',
    'doodh|anda|ande|chawal|badhaye|ghataye|kaun|konsa|kaunsa|accha|acha|achha|kab|yaar|bhai|kyunki|thoda|zyada',
  ].join('|').split('|'),
)

/** Hindi letters in Hinglish spelling (T-244). Consonants carry an "a"
 * unless a vowel sign or a halant follows. */
const CONS: Record<string, string> = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n',
  ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh',
  ष: 'sh', स: 's', ह: 'h', क़: 'k', ख़: 'kh', ग़: 'g', ज़: 'z', ड़: 'd', ढ़: 'dh', फ़: 'f',
}
const VOWEL: Record<string, string> = {
  अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au',
}
const SIGN: Record<string, string> = {
  'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
}
const NUKTA = '\u093c'
const HALANT = '\u094d'
const DIGITS = '०१२३४५६७८९'

/** Turns Hindi script into Hinglish letters, so "वजन कैसे कम करें" reads as
 * "vajan kaise kam karen". Other text passes through as it is. */
export function toLatin(text: string): string {
  if (!/[\u0900-\u097f]/.test(text)) return text
  let out = ''
  const chars = [...text.normalize('NFC')]
  for (let i = 0; i < chars.length; i++) {
    let ch = chars[i]
    if (chars[i + 1] === NUKTA) ch += chars[++i]
    const c = CONS[ch] ?? CONS[ch.normalize('NFD').charAt(0)]
    if (c !== undefined) {
      out += c
      const next = chars[i + 1]
      if (next === HALANT) i++
      else if (next && SIGN[next] !== undefined) {
        out += SIGN[next]
        i++
      } else {
        // The last letter of a word drops its "a": "vajan", not "vajana".
        // So does a middle letter between a vowel and a sounded letter:
        // "kitna", not "kitana".
        const after = next ?? ''
        const nasal = after === 'ं' || after === 'ँ'
        const endOfWord = !after || !/[\u0900-\u097f]/.test(after)
        const sounded = CONS[after] !== undefined && (SIGN[chars[i + 2]] !== undefined || /[\u0900-\u097f]/.test(chars[i + 2] ?? '') && chars[i + 2] !== HALANT)
        const midDrop = /[aeiou]$/.test(out.slice(0, -c.length)) && sounded
        if (nasal || (!endOfWord && !midDrop)) out += 'a'
      }
      continue
    }
    if (VOWEL[ch] !== undefined) out += VOWEL[ch]
    else if (ch === 'ं' || ch === 'ँ') out += 'n'
    else if (ch === 'ः') out += 'h'
    else if (ch === '।') out += '.'
    else if (DIGITS.includes(ch)) out += String(DIGITS.indexOf(ch))
    else if (SIGN[ch] === undefined && ch !== HALANT) out += ch
  }
  // Long vowels in the spelling most people type: "paani" and "pani",
  // "chaahie" and "chahiye", "neend" and "nind".
  return out
    .replace(/aa/g, 'a')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/ie\b/g, 'iye')
}

/** True when a question uses Hinglish words or Hindi script, so the answer
 * can match it. */
export function isHinglish(text: string): boolean {
  if (/[\u0900-\u097f]/.test(text)) return true
  return text.toLowerCase().split(/[^a-z]+/).some((w) => HINGLISH.has(w))
}

/** English words that show a question is in English. Used for short
 * questions like "protein?", which could be either language (T-244). */
const ENGLISH = new Set('how|what|why|when|which|is|are|can|should|does|do|much|many|best|good|bad|the|my|i'.split('|'))

/** The language a question is in: "hi", "en", or null when it could be
 * either, such as "protein?". The caller then keeps the last language. */
export function questionLanguage(text: string): 'hi' | 'en' | null {
  if (isHinglish(text)) return 'hi'
  return text.toLowerCase().split(/[^a-z]+/).some((w) => ENGLISH.has(w)) ? 'en' : null
}

/** A rough sound-alike form of a word, so Hinglish spellings meet:
 * "wazan" and "vajan", "neend" and "nind", "achchha" and "achha". */
export function fold(w: string): string {
  return w
    .replace(/chch/g, 'ch')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/ph/g, 'f')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/(.)\1+/g, '$1')
}

/** WORD_MAP by sound-alike form, for spellings the map does not list. */
const FOLDED_MAP = new Map(Object.entries(WORD_MAP).map(([k, v]) => [fold(k), v]))

/** Ends people add to words, removed so "losing" and "lose" match. */
function stem(w: string): string {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3)
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y'
  if (w.length > 4 && w.endsWith('es') && /(ch|sh|x|s)es$/.test(w)) return w.slice(0, -2)
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1)
  return w
}

/** Turns a question into the words used for matching. "kitna" stays as
 * "much", so "how much" questions still find amount cards. */
export function words(text: string): string[] {
  const out: string[] = []
  // Most text is plain English letters, which need no accent folding.
  const lower = text.toLowerCase()
  const plain = /[^ -~\s]/.test(lower) ? lower.normalize('NFKD') : lower
  for (const raw of plain.match(/[a-z0-9]+/g) ?? []) for (const w of wordForms(raw)) out.push(w)
  return out
}

/** Each typed word's search words, worked out once. The library uses a few
 * thousand words, so this small map saves most of the work. */
const FORMS = new Map<string, string[]>()

function wordForms(raw: string): string[] {
  let forms = FORMS.get(raw)
  if (forms) return forms
  forms = []
  const mapped = WORD_MAP[raw] ?? FOLDED_MAP.get(fold(raw)) ?? raw
  for (const w of mapped.split(' ')) {
    const s = stem(WORD_MAP[stem(w)] ?? w)
    if (s.length > 1 && !STOP.has(s) && !STOP.has(w)) forms.push(s)
  }
  if (FORMS.size < 50_000) FORMS.set(raw, forms)
  return forms
}

/** How much the answer text adds, next to the best way of asking. The
 * phrasings decide the match; the answer only breaks close calls. */
const ANSWER_WEIGHT = 0.15

const K1 = 1.2
const B = 0.75

/** One searchable text: a way of asking, or a card's whole answer. */
interface Doc {
  card: number
  answer: boolean
  len: number
}

/** What the ranker needs to see of an index (T-244). The full index in
 * memory and the split index loaded in parts both give this view, so they
 * rank the same way. */
export interface AskView {
  /** Number of phrasing docs, for word rarity. */
  askDocs: number
  /** Number of docs in all, phrasings and answers. */
  docCount: number
  /** How many phrasing docs hold a word, or undefined if no card uses it. */
  holding(word: string): number | undefined
  /** Flat triples for a word: doc number, card number (minus one less than
   * zero for an answer doc), and the doc's BM25 length factor. */
  postings(word: string): readonly number[] | undefined
}

export interface AskIndex extends AskView {
  cards: AskCard[]
  byId: Map<string, AskCard>
  /** Word -> flat posting triples, as AskView describes. */
  lists: Map<string, number[]>
  /** Word -> how many phrasing docs hold it. */
  askHolding: Map<string, number>
  /** Words in each doc, minus for an answer doc, so the split index can store
   * a length instead of a length factor. */
  docLen: Int32Array
  /** The length factor for a doc of a given length (T-244). */
  normOf: (len: number, answer: boolean) => number
  /** Fixes a word no card uses, or gives undefined. */
  fix: (w: string) => string | undefined
}

/** True when a and b differ by one letter added, dropped, changed, or two
 * side-by-side letters swapped. */
function oneEdit(a: string, b: string): boolean {
  if (a === b) return true
  const la = a.length
  const lb = b.length
  if (Math.abs(la - lb) > 1) return false
  let i = 0
  while (i < la && i < lb && a[i] === b[i]) i++
  if (la === lb) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)
  }
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1)
}

const deletes = (w: string) => Array.from(w, (_, i) => w.slice(0, i) + w.slice(i + 1))

/** The typo fixer (T-244), in the SymSpell way: every library word is stored
 * under each form with one letter dropped. A word no card uses is looked up
 * the same way, so "protien" finds "protein" with a few map reads, not a
 * scan of every word. Sound-alike forms catch Hinglish spellings first.
 * Words under 5 letters are left alone, since short words are too easy to
 * turn into the wrong word. */
export function buildFixer(vocab: Iterable<[string, number]>): (w: string) => string | undefined {
  const count = new Map<string, number>()
  // Small words like "chahiye" are known too, with the lowest count, so a
  // slip like "chahye" is fixed to them and then dropped.
  for (const w of STOP) if (w.length >= 4) count.set(w, -1)
  vocab = [...[...STOP].filter((w) => w.length >= 4).map((w): [string, number] => [w, -1]), ...vocab]
  const folded = new Map<string, string>()
  const byDelete = new Map<string, string[]>()
  for (const [w, n] of vocab) {
    count.set(w, n)
    const f = fold(w)
    const had = folded.get(f)
    if (!had || n > count.get(had)!) folded.set(f, w)
    if (w.length < 4) continue
    for (const d of new Set(deletes(w))) {
      const list = byDelete.get(d)
      if (list) list.push(w)
      else byDelete.set(d, [w])
    }
  }
  const better = (a: string | undefined, b: string) => (!a || count.get(b)! > count.get(a)! || (count.get(b) === count.get(a) && b < a) ? b : a)
  return (w) => {
    if (count.has(w)) return undefined
    const f = folded.get(fold(w))
    if (f) return f
    if (w.length < 5) return undefined
    let best: string | undefined
    const consider = (c: string) => {
      if (oneEdit(w, c)) best = better(best, c)
    }
    for (const c of byDelete.get(w) ?? []) consider(c)
    for (const d of deletes(w)) {
      if (count.has(d)) consider(d)
      for (const c of byDelete.get(d) ?? []) consider(c)
    }
    return best
  }
}

/** Length factors are kept to 4 places, so the split index on the web host
 * and the full index in memory give the very same scores. */
const round4 = (n: number) => Math.round(n * 1e4) / 1e4

/** Builds the search index once. Each way of asking is its own short doc,
 * so a card with 20 phrasings is not penalised for being long. Callers keep
 * the index and reuse it for every question. */
export function buildIndex(cards: AskCard[]): AskIndex {
  const docWords: string[][] = []
  const docs: Doc[] = []
  const addDoc = (card: number, text: string, answer: boolean) => {
    const ws = [...new Set(words(text))]
    docWords.push(ws)
    docs.push({ card, answer, len: ws.length })
  }
  cards.forEach((c, i) => {
    for (const q of c.hi ? [c.q, ...c.ask, c.hi.q] : [c.q, ...c.ask]) addDoc(i, q, false)
    if (c.answerSearched !== false) addDoc(i, c.answer.join(' '), true)
  })
  let askLen = 0
  let ansLen = 0
  let askDocs = 0
  for (const d of docs) {
    if (d.answer) ansLen += d.len
    else {
      askLen += d.len
      askDocs++
    }
  }
  const avgAsk = askLen / Math.max(1, askDocs)
  const avgAnswer = ansLen / Math.max(1, docs.length - askDocs)
  // One map look-up per word: its list, and how many ways of asking hold it.
  const byWord = new Map<string, { list: number[]; ask: number }>()
  const normOf = (len: number, answer: boolean) => round4(((K1 + 1) / (1 + K1 * (1 - B + B * len / (answer ? avgAnswer : avgAsk)))) * (answer ? ANSWER_WEIGHT : 1))
  const docLen = new Int32Array(docs.length)
  docs.forEach((doc, d) => {
    docLen[d] = doc.answer ? -doc.len : doc.len
    const norm = normOf(doc.len, doc.answer)
    const card = doc.answer ? -doc.card - 1 : doc.card
    for (const w of docWords[d]) {
      let entry = byWord.get(w)
      if (!entry) byWord.set(w, (entry = { list: [], ask: 0 }))
      entry.list.push(d, card, norm)
      if (!doc.answer) entry.ask++
    }
  })
  const lists = new Map<string, number[]>()
  const askHolding = new Map<string, number>()
  for (const [w, { list, ask }] of byWord) {
    lists.set(w, list)
    askHolding.set(w, ask)
  }
  // The typo fixer is built the first time a question has a word no card uses.
  let fixer: ((w: string) => string | undefined) | undefined
  return {
    cards,
    byId: new Map(cards.map((c) => [c.id, c])),
    lists,
    askHolding,
    askDocs,
    docCount: docs.length,
    docLen,
    normOf,
    holding: (w) => askHolding.get(w),
    postings: (w) => lists.get(w),
    fix: (w) => (fixer ??= buildFixer(askHolding))(w),
  }
}

export interface AskResult {
  card: AskCard | null
  /** Other close cards, best first. */
  also: AskCard[]
  /** The plain-language reason for the answer. */
  reason: string
  score: number
  /** True when no word of the question is in the library at all. */
  offTopic?: boolean
}

/** Said when a question has nothing to do with fitness, food or health. */
export const OFF_TOPIC = 'I only know about fitness, food and health.'

/** Lowest score to count as an answer. Below it we say we don't know yet,
 * which is better than a wrong answer. */
export const MIN_SCORE = 1.5

/** Share of the question's words a card must have to count as an answer. */
export const MIN_COVER = 0.6

/** Words in a question that point to a health problem, not a fitness one. */
const DOCTOR = /chest pain|seene me dard|faint|behosh|blood in|khoon aa|khoon nikal|can'?t breathe|saans nahi|suicid|starv|vomit after|throw up after|ulti karna/i

/** The k best scores, highest first, ties to the lower card number. Keeps a
 * small list instead of sorting every match. */
function topK(scores: Map<number, number>, k: number): [number, number][] {
  const out: [number, number][] = []
  const better = (a: [number, number], b: [number, number]) => a[1] > b[1] || (a[1] === b[1] && a[0] < b[0])
  for (const e of scores) {
    if (out.length === k && !better(e, out[k - 1])) continue
    let i = out.length < k ? out.length : k - 1
    out[i] = e
    while (i > 0 && better(out[i], out[i - 1])) {
      ;[out[i], out[i - 1]] = [out[i - 1], out[i]]
      i--
    }
  }
  return out
}

/** What the ranker decided, by card number. The caller turns numbers into
 * cards, from memory or from the web host. */
export type Ranked =
  | { kind: 'doctor' }
  | { kind: 'empty' }
  | { kind: 'offTopic' }
  | { kind: 'miss'; top: number[]; score: number }
  | { kind: 'hit'; top: number[]; matched: string[]; score: number }

/** The words a question is searched with. Words no card uses go through the
 * typo fixer when one is given (T-244). */
export function queryWords(question: string, fix?: (w: string) => string | undefined): string[] {
  const ws = words(toLatin(question))
  if (!fix) return [...new Set(ws)]
  return dropCalorieFrame([...new Set(ws.map((w) => fix(w) ?? w).filter((w) => !STOP.has(w)))])
}

/** "How many calories in dhokla" asks about dhokla. With a food named, the
 * frame words would pull in another food's calorie card, so they go. */
function dropCalorieFrame(qs: string[]): string[] {
  if (!qs.includes('calory') || !qs.includes('many')) return qs
  const rest = qs.filter((w) => w !== 'how' && w !== 'many')
  return rest.length >= 2 ? rest : qs
}

/** Ranks cards for a question. Pure: it reads only the view. */
export function rank(view: AskView, question: string, qWords = queryWords(question)): Ranked {
  if (DOCTOR.test(toLatin(question))) return { kind: 'doctor' }
  if (!qWords.length) return { kind: 'empty' }
  // BM25 for every doc that shares a word with the question. Flat arrays
  // keep this fast with 10,000+ cards: a score and a bit per question word.
  const docScore = new Float64Array(view.docCount)
  const docHits = new Uint32Array(view.docCount)
  const docCard = new Int32Array(view.docCount)
  const touched: number[] = []
  // How rare each word is. A word the library never uses counts as the
  // rarest, so "sodium" in "how much sodium" can't be ignored.
  const weight = new Map<string, number>()
  const rarest = Math.log(1 + (view.askDocs + 0.5) / 0.5)
  qWords.forEach((w, bit) => {
    const list = view.postings(w)
    if (!list) {
      weight.set(w, rarest)
      return
    }
    const askHolding = view.holding(w) ?? 0
    const idf = Math.log(1 + (view.askDocs - askHolding + 0.5) / (askHolding + 0.5))
    weight.set(w, idf)
    const mask = bit < 32 ? 1 << bit : 0
    for (let i = 0; i < list.length; i += 3) {
      const d = list[i]
      if (!docHits[d] && !docScore[d]) {
        touched.push(d)
        docCard[d] = list[i + 1]
      }
      docScore[d] += idf * list[i + 2]
      docHits[d] |= mask
    }
  })
  // A card scores its best way of asking, plus a little from its answer.
  const best = new Map<number, number>()
  const bonus = new Map<number, number>()
  for (const d of touched) {
    const c = docCard[d]
    const sc = docScore[d]
    if (c < 0) bonus.set(-c - 1, sc)
    else if (sc > (best.get(c) ?? -1)) best.set(c, sc)
  }
  const scores = new Map<number, number>()
  for (const [c, sc] of best) scores.set(c, sc + (bonus.get(c) ?? 0))
  const ranked = topK(scores, 4)
  const top = ranked[0]
  if (!top) return { kind: 'offTopic' }
  // Half the question's meaning, by word rarity, must be in the card. "Is
  // ashwagandha safe?" should not get the creatine card just for "safe".
  const sum = (ws: Iterable<string>) => [...ws].reduce((n, w) => n + weight.get(w)!, 0)
  // Words matched anywhere in the top card count toward coverage.
  let topMask = 0
  for (const d of touched) {
    const c = docCard[d]
    if ((c < 0 ? -c - 1 : c) === top[0]) topMask |= docHits[d]
  }
  const matched = qWords.filter((_, bit) => bit < 32 && topMask & (1 << bit))
  const covered = sum(matched) / sum(qWords)
  const ids = ranked.map(([c]) => c)
  if (top[1] < MIN_SCORE || covered < MIN_COVER) return { kind: 'miss', top: ids.slice(0, 3), score: top[1] }
  return { kind: 'hit', top: ids, matched, score: top[1] }
}

/** Turns a ranking into the answer people see. getCard gives a card by
 * number or id; related ids that are not found are skipped. */
export function toResult(r: Ranked, cardAt: (n: number) => AskCard, byId: (id: string) => AskCard | undefined): AskResult {
  switch (r.kind) {
    case 'doctor':
      return { card: byId('safety-see-doctor') ?? null, also: [], reason: 'This sounds like a health problem. A doctor should check it.', score: Infinity }
    case 'empty':
      return { card: null, also: [], reason: 'Type a few words about your question.', score: 0 }
    case 'offTopic':
      return { card: null, also: [], reason: OFF_TOPIC, score: 0, offTopic: true }
    case 'miss':
      return { card: null, also: r.top.map(cardAt), reason: "We don't have an answer for this yet.", score: r.score }
    case 'hit': {
      const card = cardAt(r.top[0])
      const related = (card.related ?? []).map(byId).filter((c): c is AskCard => !!c)
      const close = r.top.slice(1, 4).map(cardAt)
      const also = [...new Map([...related, ...close].filter((c) => c.id !== card.id).map((c) => [c.id, c])).values()].slice(0, 3)
      return { card, also, reason: `It matched these words: ${r.matched.join(', ')}.`, score: r.score }
    }
  }
}

/** Finds the best card for a question, from the full index in memory. */
export function ask(index: AskIndex, question: string): AskResult {
  return toResult(rank(index, question, queryWords(question, index.fix)), (n) => index.cards[n], (id) => index.byId.get(id))
}
