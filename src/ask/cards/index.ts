// All Ask cards (spec T-242). Each topic file holds its own cards.

import type { AskCard } from '../types'
import { BODY_CARDS } from './body'
import { FOOD_CARDS } from './food'

export const ASK_CARDS: AskCard[] = [...FOOD_CARDS, ...BODY_CARDS]
