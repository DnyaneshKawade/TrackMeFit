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

/** True when a question uses Hinglish words, so the answer can match it. */
export function isHinglish(text: string): boolean {
  return text.toLowerCase().split(/[^a-z]+/).some((w) => HINGLISH.has(w))
}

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
  for (const raw of text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)) {
    if (!raw) continue
    const mapped = WORD_MAP[raw] ?? raw
    for (const w of mapped.split(' ')) {
      const s = stem(WORD_MAP[stem(w)] ?? w)
      if (s.length > 1 && !STOP.has(s) && !STOP.has(w)) out.push(s)
    }
  }
  return out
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

export interface AskIndex {
  cards: AskCard[]
  byId: Map<string, AskCard>
  docs: Doc[]
  /** Word -> docs that hold it. Each doc is listed once per word. */
  postings: Map<string, number[]>
  /** Average length of phrasing docs and of answer docs, for BM25. */
  avgAsk: number
  avgAnswer: number
  askDocs: number
  /** Word -> how many phrasing docs hold it, so a search need not count. */
  askHolding: Map<string, number>
  /** Per doc: its word and BM25 length factor, worked out once. */
  norm: Float64Array
}

/** Builds the search index once. Each way of asking is its own short doc,
 * so a card with 20 phrasings is not penalised for being long. Callers keep
 * the index and reuse it for every question. */
export function buildIndex(cards: AskCard[]): AskIndex {
  const postings = new Map<string, number[]>()
  const docs: Doc[] = []
  const addDoc = (card: number, text: string, answer: boolean) => {
    const ws = new Set(words(text))
    const id = docs.length
    docs.push({ card, answer, len: ws.size })
    for (const w of ws) {
      let list = postings.get(w)
      if (!list) postings.set(w, (list = []))
      list.push(id)
    }
  }
  cards.forEach((c, i) => {
    for (const q of c.hi ? [c.q, ...c.ask, c.hi.q] : [c.q, ...c.ask]) addDoc(i, q, false)
    addDoc(i, c.answer.join(' '), true)
  })
  const ask = docs.filter((d) => !d.answer)
  const ans = docs.filter((d) => d.answer)
  const avg = (ds: Doc[]) => ds.reduce((n, d) => n + d.len, 0) / Math.max(1, ds.length)
  const avgAsk = avg(ask)
  const avgAnswer = avg(ans)
  const askHolding = new Map<string, number>()
  for (const [w, list] of postings) askHolding.set(w, list.reduce((n, d) => n + (docs[d].answer ? 0 : 1), 0))
  const norm = new Float64Array(docs.length)
  docs.forEach((doc, d) => {
    const a = doc.answer ? avgAnswer : avgAsk
    norm[d] = ((K1 + 1) / (1 + K1 * (1 - B + B * doc.len / a))) * (doc.answer ? ANSWER_WEIGHT : 1)
  })
  return { cards, byId: new Map(cards.map((c) => [c.id, c])), docs, postings, avgAsk, avgAnswer, askDocs: ask.length, askHolding, norm }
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

/** Finds the best card for a question. */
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

export function ask(index: AskIndex, question: string): AskResult {
  if (DOCTOR.test(question)) {
    const card = index.byId.get('safety-see-doctor') ?? null
    return { card, also: [], reason: 'This sounds like a health problem. A doctor should check it.', score: Infinity }
  }
  const qWords = [...new Set(words(question))]
  if (!qWords.length) return { card: null, also: [], reason: 'Type a few words about your question.', score: 0 }
  // BM25 for every doc that shares a word with the question. Flat arrays
  // keep this fast with 10,000+ cards: a score and a bit per question word.
  const docScore = new Float64Array(index.docs.length)
  const docHits = new Uint32Array(index.docs.length)
  const touched: number[] = []
  // How rare each word is. A word the library never uses counts as the
  // rarest, so "sodium" in "how much sodium" can't be ignored.
  const weight = new Map<string, number>()
  const rarest = Math.log(1 + (index.askDocs + 0.5) / 0.5)
  qWords.forEach((w, bit) => {
    const list = index.postings.get(w)
    if (!list) {
      weight.set(w, rarest)
      return
    }
    const askHolding = index.askHolding.get(w)!
    const idf = Math.log(1 + (index.askDocs - askHolding + 0.5) / (askHolding + 0.5))
    weight.set(w, idf)
    const mask = bit < 32 ? 1 << bit : 0
    for (const d of list) {
      if (!docHits[d] && !docScore[d]) touched.push(d)
      docScore[d] += idf * index.norm[d]
      docHits[d] |= mask
    }
  })
  // A card scores its best way of asking, plus a little from its answer.
  const best = new Map<number, number>()
  const bonus = new Map<number, number>()
  for (const d of touched) {
    const doc = index.docs[d]
    const sc = docScore[d]
    if (doc.answer) bonus.set(doc.card, sc)
    else if (sc > (best.get(doc.card) ?? -1)) best.set(doc.card, sc)
  }
  const scores = new Map<number, number>()
  for (const [c, sc] of best) scores.set(c, sc + (bonus.get(c) ?? 0))
  const ranked = topK(scores, 4)
  const top = ranked[0]
  if (!top) return { card: null, also: [], reason: OFF_TOPIC, score: 0, offTopic: true }
  // Half the question's meaning, by word rarity, must be in the card. "Is
  // ashwagandha safe?" should not get the creatine card just for "safe".
  const sum = (ws: Iterable<string>) => [...ws].reduce((n, w) => n + weight.get(w)!, 0)
  // Words matched anywhere in the top card count toward coverage.
  let topMask = 0
  for (const d of touched) if (index.docs[d].card === top[0]) topMask |= docHits[d]
  const topHits = qWords.filter((_, bit) => bit < 32 && topMask & (1 << bit))
  const covered = sum(topHits) / sum(qWords)
  if (top[1] < MIN_SCORE || covered < MIN_COVER) {
    return { card: null, also: ranked.slice(0, 3).map(([i]) => index.cards[i]), reason: "We don't have an answer for this yet.", score: top[1] }
  }
  const card = index.cards[top[0]]
  const related = (card.related ?? []).map((id) => index.byId.get(id)).filter((c): c is AskCard => !!c)
  const close = ranked.slice(1, 4).map(([i]) => index.cards[i])
  const also = [...new Map([...related, ...close].filter((c) => c.id !== card.id).map((c) => [c.id, c])).values()].slice(0, 3)
  return { card, also, reason: `It matched these words: ${[...topHits].join(', ')}.`, score: top[1] }
}
