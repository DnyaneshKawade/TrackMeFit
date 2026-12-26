// One-line meal (spec T-190): "2 roti, 1 katori dal, half plate rice"
// becomes three foods with amounts for the person to check, then log in one
// tap. Reads English and Hinglish numbers and Indian household units. Pure.

import { normalize } from './search'
import type { Food } from './types'

export interface LineItem {
  /** The part of the line this came from, as typed. */
  said: string
  count: number
  /** A unit word, like "katori" or "g"; null when none was said. */
  unit: string | null
  /** The food words to search for. */
  words: string
}

const NUMBER_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, ek: 1, two: 2, do: 2, three: 3, teen: 3, four: 4, char: 4, chaar: 4, five: 5, paanch: 5, panch: 5,
  six: 6, che: 6, chhe: 6, half: 0.5, aadha: 0.5, adha: 0.5, aadhi: 0.5, adhi: 0.5, dedh: 1.5, derh: 1.5, dhai: 2.5, dhaai: 2.5,
  quarter: 0.25, pav: 0.25, paav: 0.25,
}
const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3 }

/** Unit words, each with the words a food's amount label may use for it. */
const UNITS: Record<string, string[]> = {
  katori: ['katori', 'bowl'], bowl: ['bowl', 'katori'], cup: ['cup', 'glass'], glass: ['glass', 'cup'], plate: ['plate'],
  piece: ['piece', 'pc', 'whole', 'medium', 'small', 'large'], slice: ['slice'], spoon: ['spoon', 'tbsp', 'tablespoon'],
  tbsp: ['tbsp', 'tablespoon', 'spoon'], tsp: ['tsp', 'teaspoon'], scoop: ['scoop'], handful: ['handful'], serving: ['serving'],
  packet: ['packet', 'pack'], bottle: ['bottle'], can: ['can'], ladle: ['ladle', 'katori'],
}
/** Other spellings of the unit words. */
const UNIT_SPELLINGS: Record<string, string> = {
  katoris: 'katori', katori: 'katori', bowls: 'bowl', bowl: 'bowl', cups: 'cup', cup: 'cup', glasses: 'glass', glass: 'glass',
  plates: 'plate', plate: 'plate', pieces: 'piece', piece: 'piece', pc: 'piece', pcs: 'piece', nos: 'piece', slices: 'slice',
  slice: 'slice', spoons: 'spoon', spoon: 'spoon', chamach: 'spoon', chammach: 'spoon', tbsp: 'tbsp', tablespoon: 'tbsp',
  tablespoons: 'tbsp', tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp', scoop: 'scoop', scoops: 'scoop', handful: 'handful',
  mutthi: 'handful', serving: 'serving', servings: 'serving', packet: 'packet', packets: 'packet', pack: 'packet',
  bottle: 'bottle', bottles: 'bottle', can: 'can', cans: 'can', ladle: 'ladle', ladles: 'ladle',
}
/** Weight and volume units, in grams (1 ml counted as 1 g). */
const GRAM_UNITS: Record<string, number> = { g: 1, gm: 1, gms: 1, gram: 1, grams: 1, kg: 1000, ml: 1, l: 1000, litre: 1000, liter: 1000 }

/** Splits a typed meal into its foods: commas, "and", "aur", "+" or "&". */
export function splitLine(line: string): string[] {
  return line
    .split(/,|;|\+|&|\n|\band\b|\baur\b/i)
    .flatMap(atNumbers)
    .map((s) => s.trim())
    .filter(Boolean)
}

const isNumber = (t: string) => /^\d+([./]\d+)?$/.test(t) || (t in NUMBER_WORDS && t !== 'a' && t !== 'an') || t in FRACTIONS

/** Spoken meals have no commas: "2 roti 1 katori dal" is two parts. A new
 * part starts at a number that follows a word and comes before a word, so
 * "chicken 65" stays one food. */
function atNumbers(part: string): string[] {
  const words = part.trim().split(/\s+/)
  const out: string[][] = [[]]
  words.forEach((w, i) => {
    const t = w.toLowerCase()
    const prev = words[i - 1]?.toLowerCase()
    if (i > 0 && i < words.length - 1 && isNumber(t) && !isNumber(prev) && !(prev in UNIT_SPELLINGS)) out.push([])
    out[out.length - 1].push(w)
  })
  return out.map((x) => x.join(' '))
}

/** Reads one part, like "2 katori dal" or "half plate rice". */
export function parseItem(said: string): LineItem | null {
  let s = said.trim().toLowerCase()
  for (const [f, v] of Object.entries(FRACTIONS)) s = s.replace(f, ` ${v} `)
  s = s.replace(/(\d)\s*\/\s*(\d)/, (_, a, b) => String(Number(a) / Number(b)))
  // "200g paneer" and "2roti" are common on phones.
  s = s.replace(/(\d)([a-z])/g, '$1 $2')
  const tokens = s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9.]+/g, ' ')
    .split(' ')
    .filter((t) => t && t !== '.')
  let count = 1
  let i = 0
  let saidCount = false
  while (i < tokens.length) {
    const t = tokens[i]
    const n = /^\d+(\.\d+)?$/.test(t) ? Number(t) : NUMBER_WORDS[t]
    if (n === undefined) break
    // "1 and a half" is rare; "2 half" means 2 halves of nothing: keep the first.
    count = saidCount ? count : n
    saidCount = true
    i++
  }
  let unit: string | null = null
  const u = tokens[i]
  if (u && (GRAM_UNITS[u] !== undefined || UNIT_SPELLINGS[u])) {
    unit = GRAM_UNITS[u] !== undefined ? u : UNIT_SPELLINGS[u]
    i++
    if (tokens[i] === 'of') i++
  }
  const words = tokens.slice(i).join(' ')
  if (!words || !(count > 0) || count > 1000) return null
  return { said: said.trim(), count, unit, words }
}

/** True when the text reads like a meal, not a single food name: two or
 * more parts, or one part that starts with an amount. */
export function looksLikeMeal(text: string): boolean {
  const parts = splitLine(text)
  if (parts.length >= 2) return parts.filter((p) => parseItem(p)).length >= 2
  return parts.length === 1 && /^\s*(\d|½|¼|¾|half\b|aadha\b|adha\b|dedh\b|dhai\b)/i.test(parts[0]) && !!parseItem(parts[0])
}

export function parseMealLine(text: string): LineItem[] {
  return splitLine(text)
    .map(parseItem)
    .filter((x): x is LineItem => x !== null)
}

export interface Amount {
  grams: number
  /** How the grams were found, in plain words. */
  how: string
  /** True when we had to guess: the person should look at it. */
  check: boolean
}

const nice = (n: number) => String(Math.round(n * 100) / 100)

/** Grams for a line item of a food, with how they were found. */
export function amountOf(item: LineItem, food: Food): Amount {
  const { count, unit } = item
  if (unit && GRAM_UNITS[unit] !== undefined) {
    const grams = Math.round(count * GRAM_UNITS[unit])
    return { grams, how: `${nice(count)} ${unit}`, check: false }
  }
  const labels = food.portions.map((p) => ({ p, words: normalize(p.label).split(' ') }))
  if (unit) {
    const names = UNITS[unit] ?? [unit]
    const hit = labels.find((l) => names.some((n) => l.words.includes(n) || l.words.includes(`${n}s`)))
    if (hit) return { grams: Math.round(hit.p.grams * count), how: `${nice(count)} × ${hit.p.label}`, check: false }
  }
  // No unit, or a unit this food has no amount for: use its first amount.
  const first = food.portions[0]
  if (first) return { grams: Math.round(first.grams * count), how: `${nice(count)} × ${first.label}`, check: !!unit }
  return { grams: Math.round(100 * count), how: `${nice(count * 100)} g, a guess`, check: true }
}

/** Words in a food name, without the part in brackets. */
const nameWords = (name: string) => normalize(name.replace(/\([^)]*\)/g, ' ')).split(' ').filter((w) => w.length > 2 || /\d/.test(w))

/** The main words of a name, before any comma: "Banana, raw" is a banana. */
const mainWords = (name: string) => nameWords(name.split(',')[0])

/** A combo of foods ("Dal chawal (plate)", "2 roti + dal", "Puri with aloo
 * sabzi") when the person named only one of them. */
function isCombo(f: Food, said: Set<string>): boolean {
  const name = normalize(f.name)
  if ((/\b(plate|thali|combo)\b/.test(name) || f.name.includes('+')) && !said.has('plate') && !said.has('thali')) return true
  // "X with Y" is a combo when the person asked for Y, not X.
  const [main] = name.split(' with ')
  return name.includes(' with ') && !main.split(' ').some((w) => said.has(w))
}

/** The everyday cooked dish for plain words that also match raw or packaged
 * foods: "rice" means a plate of steamed rice, not 100 g of dry rice. */
const PLAIN_DISH: Record<string, string> = {
  rice: 'steamed rice',
  chawal: 'steamed rice',
  'toor dal': 'dal tadka toor dal',
  'arhar dal': 'dal tadka toor dal',
  'chana dal': 'chana dal tadka',
  egg: 'boiled egg',
  eggs: 'boiled egg',
  anda: 'boiled egg',
  milk: 'glass of milk full cream',
  doodh: 'glass of milk full cream',
  chai: 'chai with milk and sugar',
  paratha: 'plain paratha',
  dosa: 'plain dosa',
  coffee: 'coffee with milk and sugar',
  maggi: 'maggi instant noodles 1 packet',
}

/** Extra words to search for a line item, so its plain dish is a choice. */
export const plainDishFor = (item: LineItem): string | null => PLAIN_DISH[normalize(item.words)] ?? null

/** Orders matches for a line item (spec T-299). Plain words pick the plain
 * dish: "dal" is a bowl of dal, not a dal chawal plate. In order:
 * 1. a food with an amount named like the unit ("1 katori"), when one is given;
 * 2. the everyday dish for plain words ("rice" is steamed rice);
 * 3. a name with every word they said ("chai" is a chai, not a rusk);
 * 4. not a combo the person didn't ask for ("Puri with aloo sabzi");
 * 5. not dry or flour, unless they said so;
 * 6. fewest extra words before any comma ("Banana, raw" beats "Banana split");
 * 7. a food with an amount, then a cooked food; then search order.
 * Grams keep search order. */
export function rankForLine(matches: Food[], item: LineItem): Food[] {
  if (item.unit && GRAM_UNITS[item.unit] !== undefined) return matches
  const units = new Set(item.unit ? (UNITS[item.unit] ?? [item.unit]) : [])
  const said = new Set([...normalize(item.words).split(' '), ...units])
  const plain = plainDishFor(item)
  const unitHit = (f: Food) =>
    !units.size || f.portions.some((p) => normalize(p.label).split(' ').some((w) => units.has(w) || units.has(w.replace(/s$/, ''))))
  const has = (w: string) => said.has(w) || said.has(w.replace(/s$/, ''))
  const asked = normalize(item.words).split(' ').filter((w) => w.length > 2)
  const all = (f: Food) => { const n = new Set(nameWords(f.name).flatMap((w) => [w, w.replace(/s$/, '')])); return asked.every((w) => n.has(w)) }
  const raw = (f: Food) => nameWords(f.name).some((w) => ['dry', 'uncooked', 'powder', 'flour'].includes(w) && !said.has(w))
  const extra = (f: Food) => mainWords(f.name).filter((w) => !has(w)).length
  const key = (f: Food) => {
    const extras = extra(f)
    return [
      unitHit(f) ? 0 : 1,
      plain && normalize(f.name) === plain ? 0 : 1,
      all(f) ? 0 : 1,
      extras && isCombo(f, said) ? 1 : 0,
      raw(f) ? 1 : 0,
      extras,
      f.portions.length ? 0 : 1,
      f.state === 'cooked' ? 0 : 1,
    ]
  }
  return matches
    .map((f, i) => ({ f, i, k: key(f) }))
    .sort((a, b) => a.k.reduce((d, v, j) => d || v - b.k[j], 0) || a.i - b.i)
    .map((x) => x.f)
}
