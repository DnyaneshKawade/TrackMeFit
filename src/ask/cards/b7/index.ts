// Batch 7 cards (spec T-248), each with its Hinglish version.

import type { AskCard } from '../../types'
import { B7_PROTEIN, B7_GAIN } from './protein'
import { B7_VITAMINS, B7_WATER, B7_DRINKS } from './fuel'
import { B7_WEST } from './west'
import { B7_SOUTH } from './south'
import { B7_MOVES } from './moves'
import { B7_TRAIN } from './train'
import { B7_CARDIO, B7_YOGA, B7_HOME } from './cardio'
import { B7_HEALTH } from './health'
import { B7_WOMEN, B7_AGES } from './people'
import { B7_SLEEP, B7_MIND, B7_HABITS } from './mind'
import { B7_MYTHS } from './myths'
import { B7_LOSS } from './loss'
import { B7_SUPPS, B7_BODY, B7_SAFETY } from './body'
import { B7_PRODUCE } from './produce'
import { B7_PANTRY } from './pantry'
import { B7_OUT } from './out'
import { B7_SPORT } from './sport'
import { B7_FEASTS } from './feasts'
import { B7_DAILY } from './daily'

export const B7_CARDS: AskCard[] = [...B7_PROTEIN, ...B7_GAIN, ...B7_VITAMINS, ...B7_WATER, ...B7_DRINKS, ...B7_WEST, ...B7_SOUTH, ...B7_MOVES, ...B7_TRAIN, ...B7_CARDIO, ...B7_YOGA, ...B7_HOME, ...B7_HEALTH, ...B7_WOMEN, ...B7_AGES, ...B7_SLEEP, ...B7_MIND, ...B7_HABITS, ...B7_MYTHS, ...B7_LOSS, ...B7_SUPPS, ...B7_BODY, ...B7_SAFETY, ...B7_PRODUCE, ...B7_PANTRY, ...B7_OUT, ...B7_SPORT, ...B7_FEASTS, ...B7_DAILY]
