import { describe, expect, it } from 'vitest'
import { ASK_CARDS } from '../ask/cards'
import { TOPICS } from '../ask/types'
import { ask, buildIndex, OFF_TOPIC, words } from './ask'

// Ask matcher (spec T-242).
const index = buildIndex(ASK_CARDS)

describe('Ask matcher (T-242)', () => {
  it('1. an English question finds the right card, with the words that matched', () => {
    const r = ask(index, 'How much protein should I eat in a day?')
    expect(r.card?.id).toBe('protein-how-much')
    expect(r.reason).toMatch(/^It matched these words: .*protein/)
  })

  it('2. a Hinglish question finds the same card as English', () => {
    expect(ask(index, 'vajan kaise kam kare').card?.id).toBe('loss-how')
    expect(ask(index, 'pet ki charbi kaise ghataye').card?.id).toBe('loss-belly')
    expect(ask(index, 'roz kitna paani pina chahiye').card?.id).toBe('water-how-much')
    expect(ask(index, 'mera vajan kam nahi ho raha').card?.id).toBe('loss-slow')
    expect(ask(index, 'khoon ki kami').card?.id).toBe('vit-iron')
    expect(ask(index, 'ghutne me dard').card?.id).toBe('safety-pain')
    expect(ask(index, 'neend nahi aati').card?.id).toBe('sleep-cant-sleep')
    expect(ask(index, 'kitne badam khaye').card?.id).toBe('dish-nuts')
    expect(ask(index, 'six pack kaise banaye').card?.id).toBe('gym-abs')
    expect(ask(index, 'what is metabolism').card?.id).toBe('myth-metabolism')
    expect(ask(index, 'kabz ki problem').card?.id).toBe('cond-gut')
    expect(ask(index, 'cholesterol kaise kam kare').card?.id).toBe('cond-cholesterol')
    expect(ask(index, 'kamar dard').card?.id).toBe('cond-back-pain')
    expect(words('Vajan KAM karna hai!!')).toEqual(['weight', 'lose'])
  })

  it('3. spelling slips and word endings still match', () => {
    expect(ask(index, 'protien for vegetarians').card?.id).toBe('protein-veg')
    expect(ask(index, 'losing weight with rice').card?.id).toBe('indian-rice')
  })

  it('4. every card answers its own ways of asking', () => {
    const misses = ASK_CARDS.flatMap((c) => [c.q, ...c.ask].filter((q) => ask(index, q).card?.id !== c.id).map((q) => `${c.id}: ${q} -> ${ask(index, q).card?.id}`))
    // A few phrasings can be shared by two close cards; most must hit.
    const total = ASK_CARDS.reduce((n, c) => n + c.ask.length + 1, 0)
    expect(misses.length / total).toBeLessThan(0.05)
  })

  it('5. an unknown fitness question says so and offers close cards, never a wrong answer', () => {
    const r = ask(index, 'is astaxanthin good for muscle')
    expect(r.card).toBeNull()
    expect(r.reason).toBe("We don't have an answer for this yet.")
    // A rare word we have no card for outweighs common ones.
    expect(ask(index, 'how much molybdenum per day').card).toBeNull()
  })

  it('6. a question with nothing about fitness gets the polite off-topic line', () => {
    const r = ask(index, 'who won the election yesterday')
    expect(r.card).toBeNull()
    expect(r.offTopic).toBe(true)
    expect(r.reason).toBe(OFF_TOPIC)
  })

  it('7. chest pain or fainting always goes to the see-a-doctor card', () => {
    for (const q of ['chest pain while running', 'I fainted in the gym', 'seene me dard ho raha hai']) {
      const r = ask(index, q)
      expect(r.card?.id).toBe('safety-see-doctor')
      expect(r.card?.doctor).toBe(true)
    }
  })

  it('8. each answer offers up to 3 other questions, never itself', () => {
    const r = ask(index, 'how to build muscle')
    expect(r.also.length).toBeGreaterThan(0)
    expect(r.also.length).toBeLessThanOrEqual(3)
    expect(r.also.map((c) => c.id)).not.toContain(r.card!.id)
  })

  it('9. empty or one-letter questions ask for more words', () => {
    expect(ask(index, '  ?? ').reason).toBe('Type a few words about your question.')
  })
})

describe('Ask library (T-242)', () => {
  it('10. cards have unique ids, real topics, real related ids, sources and at least 6 ways to ask', () => {
    const ids = new Set<string>()
    const topics = new Set(TOPICS.map((t) => t.id))
    for (const c of ASK_CARDS) {
      expect(ids.has(c.id), c.id).toBe(false)
      ids.add(c.id)
      expect(topics.has(c.topic), c.id).toBe(true)
      expect(c.sources.length, c.id).toBeGreaterThan(0)
      expect(c.ask.length, c.id).toBeGreaterThanOrEqual(6)
      expect(c.answer.length, c.id).toBeGreaterThan(1)
    }
    for (const c of ASK_CARDS) for (const r of c.related ?? []) expect(ids.has(r), `${c.id} -> ${r}`).toBe(true)
  })

  it('11. a large library is still fast to search', () => {
    // About 20,000 cards, twice the 10,000 goal.
    const big = Array.from({ length: Math.ceil(20000 / ASK_CARDS.length) }, (_, n) => ASK_CARDS.map((c) => ({ ...c, id: `${c.id}-${n}` }))).flat()
    // The fastest of three builds, so a busy test machine doesn't decide it.
    let built = Infinity
    let bigIndex = buildIndex([])
    for (let run = 0; run < 3; run++) {
      const t0 = performance.now()
      bigIndex = buildIndex(big)
      built = Math.min(built, performance.now() - t0)
    }
    const t1 = performance.now()
    for (let i = 0; i < 100; i++) ask(bigIndex, 'how much protein for muscle gain')
    expect(built).toBeLessThan(1000)
    expect((performance.now() - t1) / 100).toBeLessThan(20)
  })
})

describe('Ask batch 7 (T-248)', () => {
  it('12. "how many calories in" a dish finds that dish, not another food', () => {
    expect(ask(index, 'How many calories in dhokla?').card?.id).toMatch(/dhokla/)
    expect(ask(index, 'How many calories in momos?').card?.id).toBe('food-momos')
    expect(ask(index, 'How many calories in one roti?').card?.id).toBe('kcal-roti')
    expect(ask(index, 'How many calories do I need?').card?.id).toBe('loss-count-calories')
  })

  it('13. health answers carry the "not medical advice" note', () => {
    for (const c of ASK_CARDS) {
      const text = [...c.answer, c.step ?? ''].join(' ')
      if (/\b(doctor|physio|dietitian|dentist)\b/i.test(text)) expect(c.doctor, c.id).toBe(true)
      if (['conditions', 'supplements', 'women', 'safety'].includes(c.topic)) expect(c.doctor, c.id).toBe(true)
    }
  })
})
