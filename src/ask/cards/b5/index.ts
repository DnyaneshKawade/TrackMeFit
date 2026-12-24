// Batch 5 cards (spec T-243), each with its Hinglish version (T-247).

import type { AskCard } from '../../types'
import { B5_CARDIO } from './cardio'
import { B5_FOOD } from './food'
import { B5_FOODS2 } from './foods2'
import { B5_GYM } from './gym'
import { B5_HEALTH } from './health'
import { B5_LOSS } from './loss'
import { B5_MYTHS } from './myths'
import { B5_MIND } from './mind'
import { B5_SUPPS } from './supps'

export const B5_CARDS: AskCard[] = [...B5_LOSS, ...B5_FOOD, ...B5_GYM, ...B5_HEALTH, ...B5_MIND, ...B5_CARDIO, ...B5_SUPPS, ...B5_MYTHS, ...B5_FOODS2]
