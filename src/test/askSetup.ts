// Tests read Ask cards from memory, not the web host (spec T-244).
import { ASK_CARDS } from '../ask/cards'
import { memorySource, setAskSource } from '../ask/askSource'
import { tipCards } from '../engine/weeklyTip'

setAskSource(memorySource(ASK_CARDS, tipCards))
