// "For you" lines on Ask answers (spec T-246). Pure: uses only what the app
// already knows, on the phone. Nothing is saved or sent.

import type { AskCard } from '../ask/types'

export interface AskMe {
  firstName?: string
  weightKg?: number | null
  goal?: 'lose' | 'maintain' | 'gain' | 'recomp' | null
  diet?: 'veg' | 'eggetarian' | 'nonveg' | 'vegan' | 'jain' | null
  kcal?: number | null
  proteinG?: number | null
  /** Health answers from setup, e.g. { diabetes: true }. */
  medical?: Record<string, boolean>
}

const PROTEIN = new Set(['protein-how-much', 'protein-veg', 'protein-whey', 'protein-timing', 'gain-muscle', 'gain-skinny-fat', 'protein-kidney'])
const CALORIES = new Set(['loss-how', 'loss-slow', 'loss-belly', 'loss-speed', 'loss-count-calories', 'gain-how', 'myth-metabolism'])
type Lines = {
  kidney: string
  proteinTarget: (g: number) => string
  proteinKg: (kg: number, lo: number, hi: number) => string
  water: (kg: number, l: string) => string
  kcal: (n: number) => string
  diabetes: string
  pregnant: string
  picks: Record<string, string>
  goal: Record<string, string>
  hello: (name: string) => string
}

const EN: Lines = {
  kidney: 'You told us about kidney trouble. Ask your doctor how much protein is right.',
  proteinTarget: (g) => `Your protein target is ${g} g a day.`,
  proteinKg: (kg, lo, hi) => `At ${kg} kg, aim for about ${lo} to ${hi} g a day.`,
  water: (kg, l) => `At ${kg} kg, about ${l} litres a day is a good start.`,
  kcal: (n) => `Your target is ${n} calories a day.`,
  diabetes: 'You told us you have diabetes. Check food changes with your doctor.',
  pregnant: 'You told us you are pregnant. Your doctor knows what is safe for you.',
  picks: {
    veg: 'Good veg picks: paneer, curd, dal, chana and soya.',
    jain: 'Good Jain picks: paneer, curd, moong dal and soya.',
    vegan: 'Good vegan picks: tofu, soya, dal, chana and peanuts.',
    eggetarian: 'Good picks: eggs, paneer, curd, dal and soya.',
  },
  goal: {
    lose: 'Your goal is to lose fat, so keep protein high.',
    gain: 'Your goal is to gain, so eat a little extra each day.',
    recomp: 'Your goal is to swap fat for muscle. Lift and keep protein high.',
  },
  hello: (name) => `${name}, here is what helps.`,
}

/** The same lines in Hinglish (T-247). */
const HI: Lines = {
  kidney: 'Aapne kidney ki dikkat batayi hai. Protein kitna lena hai, doctor se poocho.',
  proteinTarget: (g) => `Aapka protein target roz ${g} g hai.`,
  proteinKg: (kg, lo, hi) => `${kg} kg par roz lagbhag ${lo} se ${hi} g lo.`,
  water: (kg, l) => `${kg} kg par roz lagbhag ${l} litre se shuru karo.`,
  kcal: (n) => `Aapka target roz ${n} calories hai.`,
  diabetes: 'Aapne sugar batayi hai. Khane me badlav doctor se pooch ke karo.',
  pregnant: 'Aap pregnant ho. Kya safe hai, aapke doctor behtar jaante hain.',
  picks: {
    veg: 'Achhe veg options: paneer, dahi, dal, chana aur soya.',
    jain: 'Achhe Jain options: paneer, dahi, moong dal aur soya.',
    vegan: 'Achhe vegan options: tofu, soya, dal, chana aur moongfali.',
    eggetarian: 'Achhe options: ande, paneer, dahi, dal aur soya.',
  },
  goal: {
    lose: 'Aapka goal fat kam karna hai, toh protein zyada rakho.',
    gain: 'Aapka goal vajan badhana hai, toh roz thoda extra khao.',
    recomp: 'Aapka goal fat ko muscle se badalna hai. Weights uthao, protein zyada rakho.',
  },
  hello: (name) => `${name}, ye raha aapka jawab.`,
}

/** Up to three short lines that fit this person. Empty when we know nothing useful. */
export function forYou(card: AskCard, me: AskMe, hinglish = false): string[] {
  const t = hinglish ? HI : EN
  const out: string[] = []
  const med = me.medical ?? {}
  const kg = me.weightKg && me.weightKg > 0 ? Math.round(me.weightKg) : null
  if (PROTEIN.has(card.id)) {
    if (med.kidney) return [t.kidney]
    if (me.proteinG) out.push(t.proteinTarget(Math.round(me.proteinG)))
    else if (kg) out.push(t.proteinKg(kg, Math.round(kg * 1.4), Math.round(kg * 1.6)))
    if (me.diet && t.picks[me.diet]) out.push(t.picks[me.diet])
  }
  if (card.id === 'water-how-much' && kg) out.push(t.water(kg, (Math.round(kg * 0.35) / 10).toFixed(1)))
  if (CALORIES.has(card.id) && !med.eatingDisorder) {
    if (me.kcal) out.push(t.kcal(Math.round(me.kcal)))
    if (me.goal && t.goal[me.goal]) out.push(t.goal[me.goal])
  }
  if (card.id === 'cond-diabetes' && med.diabetes) out.push(t.diabetes)
  if (card.id === 'women-pregnancy' && med.pregnant) out.push(t.pregnant)
  return out.slice(0, 3)
}

/** "Asha, here is what helps." or null with no name. */
export function hello(me: AskMe, hinglish = false): string | null {
  const name = me.firstName?.trim()
  return name ? (hinglish ? HI : EN).hello(name) : null
}
