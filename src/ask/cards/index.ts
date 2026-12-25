// All Ask cards (spec T-242). Each topic file holds its own cards.

import type { AskCard } from '../types'
import { HI_BASICS } from './hi/basics'
import { HI_BATCH4 } from './hi/batch4'
import { HI_HEALTH } from './hi/health'
import { HI_MORE } from './hi/more'
import { BODY_CARDS } from './body'
import { DISH_CARDS } from './dishes'
import { FOOD_CARDS } from './food'
import { GYM_CARDS } from './gym'
import { HEALTH_CARDS } from './health'
import { MIND_CARDS } from './mind'
import { MORE_CARDS } from './more'
import { MOVE_CARDS } from './moves'
import { SUPPLEMENT_CARDS } from './supplements'
import { B5_CARDS } from './b5'
import { B6_CARDS } from './b6'
import { B7_CARDS } from './b7'
import { DISHDB_CARDS } from './dishdb'
import { FOODDB_CARDS } from './fooddb'
import { BURN_CARDS } from './burn'
import { MOVEFACT_CARDS } from './movefacts'
import { KIT_CARDS } from './movefacts/kits'
import { LIGHTDB_CARDS } from './lightdb'
import { VSMOVE_CARDS } from './vsmove'
import { VSFOOD_CARDS } from './vsfood'

const ALL: AskCard[] = [...FOOD_CARDS, ...BODY_CARDS, ...SUPPLEMENT_CARDS, ...HEALTH_CARDS, ...MOVE_CARDS, ...MIND_CARDS, ...DISH_CARDS, ...GYM_CARDS, ...MORE_CARDS, ...B5_CARDS, ...B6_CARDS, ...B7_CARDS, ...DISHDB_CARDS, ...FOODDB_CARDS, ...BURN_CARDS, ...MOVEFACT_CARDS, ...KIT_CARDS, ...LIGHTDB_CARDS, ...VSMOVE_CARDS, ...VSFOOD_CARDS]

const HI = { ...HI_BASICS, ...HI_HEALTH, ...HI_MORE, ...HI_BATCH4 }

/** Answers that send people to a health worker. */
const SEES_DOCTOR = /\b(doctor|physio|dietitian|dentist)\b/i
/** Topics about health, where every answer carries the note (store health rules, T-248). */
const HEALTH_TOPICS = new Set(['conditions', 'supplements', 'women', 'safety'])

/** True when the card should show the "not medical advice" note. */
function needsNote(c: AskCard): boolean {
  return c.doctor === true || HEALTH_TOPICS.has(c.topic) || SEES_DOCTOR.test([...c.answer, c.step ?? ''].join(' '))
}

/** Every card, with its Hinglish version and the health note attached (T-247, T-248). */
export const ASK_CARDS: AskCard[] = ALL.map((c) => ({ ...c, ...(HI[c.id] ? { hi: HI[c.id] } : {}), ...(needsNote(c) ? { doctor: true } : {}) }))
