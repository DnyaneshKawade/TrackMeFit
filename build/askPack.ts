// Writes the split Ask index (spec T-244) as files under /ask/ in each
// build, and serves the same files from memory in the dev server.

import type { Plugin } from 'vite'
import { ASK_CARDS } from '../src/ask/cards'
import { buildPack } from '../src/engine/askPack'
import { tipCards } from '../src/engine/weeklyTip'

/** Path under /ask/ -> file text. meta.json names the folder of this build's
 * files, so a phone never mixes files from two builds. */
export function askFiles(): Map<string, string> {
  const pack = buildPack(ASK_CARDS, tipCards)
  const v = pack.meta.v
  const files = new Map<string, string>([['meta.json', JSON.stringify(pack.meta)]])
  pack.postings.forEach((p, i) => files.set(`${v}/p${i}.json`, JSON.stringify(p)))
  pack.cards.forEach((c, i) => files.set(`${v}/c${i}.json`, JSON.stringify(c)))
  files.set(`${v}/tips.json`, JSON.stringify(pack.tips))
  files.set(`${v}/vocab.json`, JSON.stringify(pack.vocab))
  return files
}

export function askPack(): Plugin {
  let files: Map<string, string> | null = null
  return {
    name: 'tmf-ask-pack',
    configureServer(server) {
      server.middlewares.use('/ask/', (req, res, next) => {
        const body = (files ??= askFiles()).get((req.url ?? '').replace(/^\//, '').split('?')[0])
        if (body === undefined) return next()
        res.setHeader('Content-Type', 'application/json')
        res.end(body)
      })
    },
    handleHotUpdate({ file }) {
      if (file.includes('/src/ask/cards/') || file.endsWith('/src/engine/ask.ts')) files = null
    },
    generateBundle() {
      for (const [path, source] of askFiles()) this.emitFile({ type: 'asset', fileName: `ask/${path}`, source })
    },
  }
}
