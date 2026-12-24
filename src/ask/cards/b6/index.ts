// Batch 6 cards (spec T-243), each with its Hinglish version (T-247).

import type { AskCard } from '../../types'
import { B6_DISHES } from './dishes'
import { B6_MOVES } from './moves'
import { B6_BODY } from './body'
import { B6_PAIN } from './pain'
import { B6_FOODS } from './foods'
import { B6_DIETS } from './diets'
import { B6_LIFE } from './life'
import { B6_TRAIN } from './train'
import { B6_PEOPLE } from './people'

export const B6_CARDS: AskCard[] = [...B6_DISHES, ...B6_MOVES, ...B6_BODY, ...B6_PAIN, ...B6_FOODS, ...B6_DIETS, ...B6_LIFE, ...B6_TRAIN, ...B6_PEOPLE]
