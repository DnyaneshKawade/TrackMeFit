// @vitest-environment jsdom
// Spec T-244: the split Ask index, typo fixer, Hindi script and caches.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AskBox, OFFLINE } from './AskBox'
import { memorySource, setAskSource } from './askSource'
import { tipCards } from '../engine/weeklyTip'
import { readFileSync } from 'node:fs'
import { ASK_CARDS } from './cards'
import { ask, buildIndex, queryWords, questionLanguage, toLatin, fold } from '../engine/ask'
import { buildPack, packView, unpackFile, wordFiles } from '../engine/askPack'
import { packSource } from './askSource'
import { Lru } from './lru'
import { askFiles } from '../../build/askPack'

/** A pretend web host that counts what is fetched. */
function host(fail = false) {
  const files = askFiles()
  const got: string[] = []
  const get = async (url: string) => {
    got.push(url)
    const body = files.get(url.replace('/ask/', ''))
    if (fail || body === undefined) return { ok: false, json: async () => null }
    return { ok: true, json: async () => JSON.parse(body) }
  }
  return { files, got, source: packSource('/ask/', get) }
}

describe('Split Ask index (T-244)', () => {
  const index = buildIndex(ASK_CARDS)

  it('1. the split index gives the same answer as the full library for every way of asking', async () => {
    const { source } = host()
    const asks = ASK_CARDS.flatMap((c) => [c.q, c.ask[0], c.hi?.q ?? c.q])
    for (const q of asks) {
      const a = await source.ask(q)
      const b = ask(index, q)
      expect([q, a.card?.id, a.also.map((c) => c.id)]).toEqual([q, b.card?.id, b.also.map((c) => c.id)])
    }
  })

  it('2. a question loads only the index files for its words and the card files it shows', async () => {
    const { source, got } = host()
    await source.ask('how much protein do I need')
    // A very common word may sit in a few parts (T-249); only those load.
    const { meta, vocab } = buildPack(ASK_CARDS)
    const words = new Set(queryWords('how much protein do I need').flatMap((w) => (w in vocab ? wordFiles(meta, w) : []))).size
    const postingFiles = got.filter((u) => /\/p\d+\.json$/.test(u)).length
    const cardFiles = got.filter((u) => /\/c\d+\.json$/.test(u)).length
    expect(got[0]).toBe('/ask/meta.json')
    expect(postingFiles).toBeLessThanOrEqual(words)
    expect(cardFiles).toBeGreaterThan(0)
    expect(cardFiles).toBeLessThanOrEqual(6)
  })

  it('3. asking again reads the files from the cache, not the host', async () => {
    const { source, got } = host()
    await source.ask('how much water a day')
    const first = got.length
    await source.ask('how much water a day')
    expect(got.length).toBe(first)
  })

  it('4. the typo fixer finds the word meant, and drops slips of small words', () => {
    expect(ask(index, 'how much protien daily').card?.id).toBe('protein-how-much')
    expect(ask(index, 'is creatin safe').card?.id).toBe('supp-creatine')
    expect(queryWords('kitna paani peena chahye', index.fix)).toEqual(['much', 'water', 'drink'])
    expect(ask(index, 'who won the election').offTopic).toBe(true)
  })

  it('5. Hinglish spellings that sound alike meet, and Hindi script reads as Hinglish', () => {
    expect(fold('wazan')).toBe(fold('vajan'))
    expect(fold('neend')).toBe(fold('nind'))
    expect(toLatin('वजन कैसे कम करें')).toBe('vajan kaise kam karen')
    expect(toLatin('रोज़ कितना पानी पीना चाहिए')).toBe('roz kitna pani pina chahiye')
    expect(ask(index, 'वजन कैसे कम करें').card?.id).toBe(ask(index, 'vajan kaise kam kare').card?.id)
    expect(ask(index, 'पेट की चर्बी कैसे कम करें').card?.id).toBe('loss-belly')
    expect(questionLanguage('वजन कैसे कम करें')).toBe('hi')
  })

  it('6. a short question in either language gives no language of its own', () => {
    expect(questionLanguage('protein?')).toBeNull()
    expect(questionLanguage('how much protein')).toBe('en')
    expect(questionLanguage('kitna protein')).toBe('hi')
  })

  it('7. when the files cannot load, the search fails so the box can say why', async () => {
    const { source } = host(true)
    await expect(source.ask('how much protein')).rejects.toThrow()
  })

  it('8. the app no longer carries the cards, and every split file stays small', () => {
    for (const f of ['src/ask/AskBox.tsx', 'src/ask/WeeklyTip.tsx']) expect(readFileSync(f, 'utf8')).not.toMatch(/from '\.\/cards'|import\('\.\/cards'\)/)
    const pack = buildPack(ASK_CARDS)
    for (const p of pack.postings) expect(JSON.stringify(p).length).toBeLessThan(120_000)
    for (const c of pack.cards) expect(JSON.stringify(c).length).toBeLessThan(120_000)
    expect(pack.tips.length).toBeLessThanOrEqual(520)
  })

  it('9. the cache keeps the newest files and drops the oldest', () => {
    const lru = new Lru<number, string>(2)
    lru.set(1, 'a')
    lru.set(2, 'b')
    lru.get(1)
    lru.set(3, 'c')
    expect([lru.get(1), lru.get(2), lru.get(3), lru.size]).toEqual(['a', undefined, 'c', 2])
  })

  it('10. a library of 20,000 cards, twice the goal, still splits into small files', () => {
    const big = Array.from({ length: Math.ceil(20000 / ASK_CARDS.length) }, (_, n) => ASK_CARDS.map((c) => ({ ...c, id: `${c.id}-${n}` }))).flat()
    const pack = buildPack(big)
    expect(pack.meta.shards).toBeGreaterThan(8)
    const sizes = pack.postings.map((p) => JSON.stringify(p).length)
    expect(Math.max(...sizes)).toBeLessThan(250_000)
    // A very common word is cut into parts in other files (T-249).
    expect(pack.meta.parts?.calory).toBeGreaterThan(1)
    const view = packView(pack.meta, new Map(pack.postings.map((p, i) => [i, unpackFile(p, pack.meta)])))
    expect(view.postings('calory')!.length / 3).toBe(buildIndex(big).lists.get('calory')!.length / 3)
  })

  it('13. the first file has no card id list or word list, and still finds the see-a-doctor card', () => {
    const meta = buildPack(ASK_CARDS).meta
    expect('ids' in meta).toBe(false)
    expect('vocab' in meta).toBe(false)
    expect(ASK_CARDS[meta.doctor!].id).toBe('safety-see-doctor')
  })

  it('15. every file of an everyday question word is preloaded, so Ask stays fast', () => {
    // Generated cards that repeat an everyday word split its list into
    // parts. Each part must preload, or it loads late on a slow phone (T-250).
    const { meta } = buildPack(ASK_CARDS)
    for (const w of queryWords('vajan kaise kam kare', () => undefined).concat(queryWords('how much protein should i eat', () => undefined))) {
      for (const f of wordFiles(meta, w)) expect(meta.hot, w).toContain(f)
    }
  })

  it('14. a plain question never loads the word list; a typo loads it once and is fixed', async () => {
    const { source, got } = host()
    await source.ask('how much protein do I need')
    expect(got.some((u) => u.endsWith('/vocab.json'))).toBe(false)
    const r = await source.ask('is creatin safe')
    expect(r.card?.id).toBe('supp-creatine')
    expect(got.filter((u) => u.endsWith('/vocab.json')).length).toBe(1)
  })

  afterEach(() => {
    cleanup()
    setAskSource(memorySource(ASK_CARDS, tipCards))
  })

  it('11. with no internet on first use, the box says so and saves nothing', async () => {
    setAskSource(host(true).source)
    const onMiss = vi.fn()
    render(<AskBox onClose={() => {}} onMiss={onMiss} listen={null} />)
    fireEvent.change(screen.getByLabelText('Your question'), { target: { value: 'how much protein' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    expect(await screen.findByText(OFFLINE)).toBeTruthy()
    expect(onMiss).not.toHaveBeenCalled()
  })

  it('12. a short question keeps the language the person used last', async () => {
    render(<AskBox onClose={() => {}} listen={null} />)
    fireEvent.change(screen.getByLabelText('Your question'), { target: { value: 'kitna protein chahiye roz' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    await screen.findByRole('article', { name: 'Roz kitna protein chahiye?' })
    fireEvent.change(screen.getByLabelText('Your question'), { target: { value: 'protein' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    expect((await screen.findAllByRole('article'))[0].closest('main')?.getAttribute('lang')).toBe('hi-Latn')
  })
})
