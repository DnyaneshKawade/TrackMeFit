// Where a food's numbers come from, and whether we trust them (spec T-049).
// Search shows a "Checked" badge and the amount screen says why. Repeats of
// the same food (same name, brand and numbers) show once in search. Pure.

import { energyMismatch, standInWords, usesStandIn, type Food, type FoodSource } from './types'

/** The short source name next to each search result. */
export const SOURCE_NAME: Record<FoodSource, string> = {
  trackMeFit: 'Indian dish',
  usda: 'USDA',
  ifct: 'Indian food tables',
  indb: 'Indian food tables',
  openFoodFacts: 'Open Food Facts',
  user: 'My food',
  community: 'Member food',
  aiEstimate: 'Estimate',
}

export interface FoodCheck {
  checked: boolean
  /** The plain line on the amount screen. */
  reason: string
}

/** Calories roughly match protein, carbs and fat (as the dish database test). */
export const numbersAddUp = (f: Food) => {
  const gap = energyMismatch(f.per100g)
  return gap < 0.2 || gap * f.per100g.kcal < 15
}

/** "Paneer and jaggery numbers come from similar foods for now." */
function standInReason(words: string[]): string {
  if (!words.length) return 'A close guess. Some numbers come from a similar food for now.'
  const list = words.length === 1 ? words[0] : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
  const one = words.length === 1
  return `A close guess. ${list[0].toUpperCase()}${list.slice(1)} numbers come from ${one ? 'a similar food' : 'similar foods'} for now.`
}

/** Lab tables and our own recipes are checked. Pack labels, people's own
 * foods and estimates are not, and a label whose numbers don't add up says so. */
export function foodCheck(f: Food): FoodCheck {
  if (usesStandIn(f)) return { checked: false, reason: standInReason(standInWords(f)) }
  switch (f.source) {
    case 'usda':
      return { checked: true, reason: 'Checked. Lab numbers from USDA, a US food agency.' }
    case 'ifct':
    case 'indb':
      return { checked: true, reason: 'Checked. Lab numbers from Indian food tables.' }
    case 'trackMeFit':
      return {
        checked: true,
        reason: f.state === 'cooked' ? 'Checked. Worked out from a standard home recipe. Your cooking may differ.' : 'Checked. From our own food list.',
      }
    case 'community':
      return { checked: true, reason: 'Checked. Shared by a member and checked by our team.' }
    case 'aiEstimate':
      return { checked: false, reason: 'A guess, not checked. It may be off.' }
  }
  const odd = numbersAddUp(f) ? '' : ' These numbers don’t add up. Check the label.'
  if (f.source === 'user') return { checked: false, reason: 'Your own food. Values are what you entered.' + odd }
  return { checked: false, reason: 'From the pack label. Not checked by us.' + odd }
}

/** Which repeat to keep: own foods, then checked sources, then pack labels. */
const RANK: Record<FoodSource, number> = { user: 0, trackMeFit: 1, ifct: 2, indb: 3, usda: 4, community: 5, openFoodFacts: 6, aiEstimate: 7 }

const words = (s: string | undefined) => (s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** Same numbers: calories within 2% (or 2), protein, carbs and fat within 1 g per 100 g. */
const sameNumbers = (a: Food, b: Food) =>
  Math.abs(a.per100g.kcal - b.per100g.kcal) <= Math.max(2, 0.02 * a.per100g.kcal) &&
  Math.abs(a.per100g.proteinG - b.per100g.proteinG) <= 1 &&
  Math.abs(a.per100g.carbG - b.per100g.carbG) <= 1 &&
  Math.abs(a.per100g.fatG - b.per100g.fatG) <= 1

/** Search results with repeats shown once, in the place of the first one.
 * The one kept has the best source, then the most portions. Records are not
 * changed, so barcodes and recent foods still find every one. */
export function mergeDuplicates(results: Food[]): Food[] {
  const out: Food[] = []
  const byName = new Map<string, number[]>()
  for (const f of results) {
    const key = `${words(f.name)}|${words(f.brand)}`
    const slots = byName.get(key) ?? []
    const at = slots.find((i) => sameNumbers(out[i], f))
    if (at === undefined) {
      byName.set(key, [...slots, out.length])
      out.push(f)
      continue
    }
    const kept = out[at]
    if (RANK[f.source] < RANK[kept.source] || (RANK[f.source] === RANK[kept.source] && f.portions.length > kept.portions.length)) out[at] = f
  }
  return out
}
