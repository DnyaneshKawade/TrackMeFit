/// <reference types="vitest" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildId, stampServiceWorker } from './build/swStamp'
import { deletePage, privacyPage, termsPage } from './build/privacyPage'
import { appVersion, changesPage, parseLog } from './build/changelog'
import { welcomePage } from './build/welcomePage'
import { askPack } from './build/askPack'

// The version and "What's new" page come from the work log (T-056).
const log = parseLog(readFileSync('tasks/LOG.md', 'utf8'))

// After a production build, name the offline cache after this build so the
// service worker drops the previous deploy's files.
function stampSw(): Plugin {
  let outDir = 'dist'
  let files: string[] = []
  return {
    name: 'tmf-stamp-sw',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir
    },
    generateBundle(_, bundle) {
      files = Object.keys(bundle)
    },
    closeBundle() {
      const path = resolve(outDir, 'sw.js')
      writeFileSync(path, stampServiceWorker(readFileSync(path, 'utf8'), buildId(files)))
    },
  }
}

// Writes the privacy policy as a plain page at /privacy.html (T-077), and
// how to delete an account at /delete-account.html (T-098), and the terms of
// use at /terms.html (T-168), and what's new at /changes.html (T-056).
function privacy(): Plugin {
  let outDir = 'dist'
  return {
    name: 'tmf-privacy',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir
    },
    closeBundle() {
      writeFileSync(resolve(outDir, 'privacy.html'), privacyPage())
      writeFileSync(resolve(outDir, 'delete-account.html'), deletePage())
      writeFileSync(resolve(outDir, 'terms.html'), termsPage())
      writeFileSync(resolve(outDir, 'changes.html'), changesPage(log))
      writeFileSync(resolve(outDir, 'welcome.html'), welcomePage())
      // The welcome page uses the app's fonts at fixed names (T-285).
      mkdirSync(resolve(outDir, 'fonts'), { recursive: true })
      copyFileSync(resolve('node_modules/@fontsource-variable/sora/files/sora-latin-wght-normal.woff2'), resolve(outDir, 'fonts/sora.woff2'))
      copyFileSync(resolve('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'), resolve(outDir, 'fonts/inter.woff2'))
    },
  }
}

// The Supabase client loads its file storage and live-update parts at
// start. These stand-ins load them only when first used (T-172).
const LEAN: Record<string, string> = {
  '@supabase/realtime-js': resolve('src/sb/realtimeShim.ts'),
  '@supabase/storage-js': resolve('src/sb/storageShim.ts'),
}
function leanSupabase(): Plugin {
  return {
    name: 'tmf-lean-supabase',
    enforce: 'pre',
    resolveId(id, importer) {
      if (LEAN[id] && importer?.includes('/@supabase/supabase-js/')) return LEAN[id]
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [leanSupabase(), react(), stampSw(), privacy(), askPack()],
  define: { __APP_VERSION__: JSON.stringify(appVersion(log)) },
  // Ask reads its cards from memory in tests (T-244).
  test: { setupFiles: ['src/test/askSetup.ts'] },
})
