// Smart food search (spec T-190): reads what the person wants from plain
// words, like "veg snack under 200 calories" or "high protein", and filters
// and sorts our own foods. No AI and no server: rules on the phone. Pure.

import { tagsFromText } from './dietTags'
import { normalize } from './search'
import type { DietTag, Food } from './types'

export type DietWord = 'veg' | 'vegan' | 'jain' | 'eggetarian' | 'nonveg'

export interface SmartQuery {
  /** The words left to search by name, after the wishes are taken out. */
  text: string
  diet?: DietWord
  highProtein?: boolean
  lowFat?: boolean
  lowCarb?: boolean
  lowCalorie?: boolean
  /** Calories in one serving at most. */
  maxKcal?: number
  /** Protein in one serving at least, in grams. */
  minProteinG?: number
}

/** True when the words asked for more than a name. */
export const isSmart = (q: SmartQuery) =>
  !!(q.diet || q.highProtein || q.lowFat || q.lowCarb || q.lowCalorie || q.maxKcal !== undefined || q.minProteinG !== undefined)

const DIET_PHRASES: [string, DietWord][] = [
  ['non veg', 'nonveg'], ['nonveg', 'nonveg'], ['non vegetarian', 'nonveg'],
  ['vegan', 'vegan'], ['jain', 'jain'], ['eggetarian', 'eggetarian'],
  ['vegetarian', 'veg'], ['veg', 'veg'], ['shakahari', 'veg'],
]
const HIGH_PROTEIN = ['high protein', 'protein rich', 'rich in protein', 'high in protein', 'more protein', 'lots of protein']
const LOW_FAT = ['low fat', 'less fat']
const LOW_CARB = ['low carb', 'low carbs', 'less carbs', 'less carb']
const LOW_CAL = ['low calorie', 'low calories', 'low cal']
/** Words that only say when or what kind; we don't sort by meal yet. */
const FILLER = new Set([
  'breakfast', 'nashta', 'lunch', 'dinner', 'snack', 'snacks', 'meal', 'meals', 'food', 'foods', 'something', 'some',
  'item', 'items', 'option', 'options', 'idea', 'ideas', 'for', 'a', 'an', 'the', 'with', 'in', 'of', 'per', 'serving', 'healthy',
])
const CAL = '(?:calories|calorie|cals|cal|kcal)'
const LESS = '(?:under|below|less than|max|upto|up to|within|not more than)'
const MORE = '(?:over|above|more than|at least|atleast|min|mini?mum)'

/** Takes a phrase out of the text, returning whether it was there. */
function take(s: { t: string }, phrases: string[]): boolean {
  for (const p of phrases) {
    const re = new RegExp(`(^| )${p}( |$)`)
    if (re.test(s.t)) {
      s.t = s.t.replace(re, ' ').replace(/ +/g, ' ').trim()
      return true
    }
  }
  return false
}

export function parseSmartQuery(query: string): SmartQuery {
  const s = { t: normalize(query) }
  const q: SmartQuery = { text: '' }
  // Numbers first, so "under 200 calories" is not read as a name.
  const kcal = new RegExp(`(?:^| )(?:${LESS} )?(\\d{2,4}) ?${CAL}(?: or less| and less| se kam)?(?= |$)`).exec(s.t)
  if (kcal) {
    q.maxKcal = Number(kcal[1])
    s.t = s.t.replace(kcal[0], ' ').trim()
  }
  const prot = new RegExp(`(?:^| )(?:${MORE} )?(\\d{1,3}) ?(?:g|gm|grams|gram)? protein(?: or more)?(?= |$)`).exec(s.t)
  if (prot) {
    q.minProteinG = Number(prot[1])
    s.t = s.t.replace(prot[0], ' ').trim()
  }
  for (const [p, d] of DIET_PHRASES) {
    if (take(s, [p])) {
      q.diet = d
      break
    }
  }
  if (take(s, HIGH_PROTEIN)) q.highProtein = true
  if (take(s, LOW_FAT)) q.lowFat = true
  if (take(s, LOW_CARB)) q.lowCarb = true
  if (take(s, LOW_CAL)) q.lowCalorie = true
  const words = s.t.split(' ').filter((w) => w && !FILLER.has(w))
  q.text = isSmart(q) ? words.join(' ') : normalize(query)
  // A diet alone, like "veg biryani" or just "veg", still searches the name.
  if (q.diet && onlyDietLeft(q)) q.text = normalize(query)
  return q
}

/** True when the only wish is a diet: then the words are a name too. */
const onlyDietLeft = (q: SmartQuery) => isSmart({ ...q, diet: undefined, text: '' }) === false

/** Foods each diet leaves out. */
const LEAVES_OUT: Record<Exclude<DietWord, 'nonveg'>, DietTag[]> = {
  veg: ['meat', 'fish', 'egg'],
  eggetarian: ['meat', 'fish'],
  vegan: ['meat', 'fish', 'egg', 'dairy', 'honey'],
  jain: ['meat', 'fish', 'egg', 'honey', 'root', 'onion_garlic'],
}

/** A food's tags, guessed from its name when it has none. */
export const tagsOf = (f: Food): Set<DietTag> =>
  f.tags ? new Set(f.tags) : tagsFromText([f.name, ...(f.aliases ?? []), f.brand ?? ''].join(' '))

/** One serving: the food's first amount, or 100 g when it has none. */
export function serving(f: Food): { label: string; grams: number; kcal: number; proteinG: number } {
  const p = f.portions[0]
  const grams = p?.grams ?? 100
  const k = grams / 100
  return {
    label: p ? `${p.label} (${grams} g)` : '100 g',
    grams,
    kcal: Math.round(f.per100g.kcal * k),
    proteinG: Math.round(f.per100g.proteinG * k * 10) / 10,
  }
}

const share = (g: number, perG: number, kcal: number) => (kcal > 0 ? (g * perG) / kcal : 0)

/** Whether a food fits every wish. Thresholds follow food label rules: low
 * fat is 3 g or less per 100 g, low calorie 40 calories or less per 100 g
 * (FSSAI and Codex). High protein means 20% of calories or more. */
export function fits(f: Food, q: SmartQuery): boolean {
  const p = f.per100g
  if (q.diet) {
    const tags = tagsOf(f)
    if (q.diet === 'nonveg') {
      if (!tags.has('meat') && !tags.has('fish') && !tags.has('egg')) return false
    } else if (LEAVES_OUT[q.diet].some((t) => tags.has(t))) return false
  }
  if (q.highProtein && share(p.proteinG, 4, p.kcal) < 0.2) return false
  if (q.lowFat && p.fatG > 3) return false
  if (q.lowCarb && share(p.carbG, 4, p.kcal) > 0.2) return false
  if (q.lowCalorie && p.kcal > 40) return false
  const one = serving(f)
  if (q.maxKcal !== undefined && one.kcal > q.maxKcal) return false
  if (q.minProteinG !== undefined && one.proteinG < q.minProteinG) return false
  return true
}

/** Protein per calorie first when protein was asked for, fewest calories
 * first for a calorie wish; otherwise the order stays as found. */
export function smartSort(foods: Food[], q: SmartQuery): Food[] {
  const protein = q.highProtein || q.minProteinG !== undefined
  const light = q.lowCalorie || q.maxKcal !== undefined
  if (!protein && !light) return foods
  const key = new Map(foods.map((f) => [f, protein ? -share(f.per100g.proteinG, 1, f.per100g.kcal) : serving(f).kcal]))
  return [...foods].sort((a, b) => key.get(a)! - key.get(b)!)
}

/** The wishes we understood, in plain words, to show above the results. */
export function smartSummary(q: SmartQuery): string {
  const parts: string[] = []
  const DIET: Record<DietWord, string> = { veg: 'veg', vegan: 'vegan', jain: 'Jain', eggetarian: 'veg or egg', nonveg: 'non-veg' }
  if (q.diet) parts.push(DIET[q.diet])
  if (q.highProtein) parts.push('high protein')
  if (q.lowFat) parts.push('low fat')
  if (q.lowCarb) parts.push('low carbs')
  if (q.lowCalorie) parts.push('low calories')
  if (q.maxKcal !== undefined) parts.push(`up to ${q.maxKcal} calories`)
  if (q.minProteinG !== undefined) parts.push(`at least ${q.minProteinG} g protein`)
  if (q.text) parts.push(`“${q.text}”`)
  return `Showing ${parts.join(', ')}.`
}
