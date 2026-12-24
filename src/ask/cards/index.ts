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

const ALL: AskCard[] = [...FOOD_CARDS, ...BODY_CARDS, ...SUPPLEMENT_CARDS, ...HEALTH_CARDS, ...MOVE_CARDS, ...MIND_CARDS, ...DISH_CARDS, ...GYM_CARDS, ...MORE_CARDS, ...B5_CARDS, ...B6_CARDS, ...B7_CARDS]

const HI = { ...HI_BASICS, ...HI_HEALTH, ...HI_MORE, ...HI_BATCH4 }

/** Every card, with its Hinglish version attached (T-247). */
export const ASK_CARDS: AskCard[] = ALL.map((c) => (HI[c.id] ? { ...c, hi: HI[c.id] } : c))
