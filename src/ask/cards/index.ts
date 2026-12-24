// All Ask cards (spec T-242). Each topic file holds its own cards.

import type { AskCard } from '../types'
import { BODY_CARDS } from './body'
import { DISH_CARDS } from './dishes'
import { FOOD_CARDS } from './food'
import { GYM_CARDS } from './gym'
import { HEALTH_CARDS } from './health'
import { MIND_CARDS } from './mind'
import { MORE_CARDS } from './more'
import { MOVE_CARDS } from './moves'
import { SUPPLEMENT_CARDS } from './supplements'

export const ASK_CARDS: AskCard[] = [...FOOD_CARDS, ...BODY_CARDS, ...SUPPLEMENT_CARDS, ...HEALTH_CARDS, ...MOVE_CARDS, ...MIND_CARDS, ...DISH_CARDS, ...GYM_CARDS, ...MORE_CARDS]
