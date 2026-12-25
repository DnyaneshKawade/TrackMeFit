/// <reference types="vitest" />
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildId, shellFiles, stampServiceWorker } from './build/swStamp'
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
  let sized: { name: string; bytes: number }[] = []
  return {
    name: 'tmf-stamp-sw',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir
    },
    generateBundle(_, bundle) {
      files = Object.keys(bundle)
      sized = Object.values(bundle).map((f) => ({ name: f.fileName, bytes: f.type === 'chunk' ? f.code.length : typeof f.source === 'string' ? f.source.length : f.source.byteLength }))
    },
    closeBundle() {
      // Style-only parts get no script file, so only files on disk count.
      const path = resolve(outDir, 'sw.js')
      writeFileSync(path, stampServiceWorker(readFileSync(path, 'utf8'), buildId(files), shellFiles(sized.filter((f) => existsSync(resolve(outDir, f.name))))))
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

// Speed (T-299): the page asks for the two Latin fonts at once, rather than
// after the styles load, and opens the link to the database early.
function earlyLinks(): Plugin {
  let supabaseUrl = ''
  return {
    name: 'tmf-early-links',
    apply: 'build',
    configResolved(c) {
      supabaseUrl = loadEnv(c.mode, process.cwd(), 'VITE_').VITE_SUPABASE_URL ?? ''
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const fonts = Object.keys(ctx.bundle ?? {}).filter((f) => /^assets\/(inter|sora)-latin-wght-normal-[^/]+\.woff2$/.test(f))
        const tags = fonts.map((f) => ({ tag: 'link', attrs: { rel: 'preload', href: `/${f}`, as: 'font', type: 'font/woff2', crossorigin: '' }, injectTo: 'head' as const }))
        if (/^https:\/\/[a-z0-9.-]+$/.test(supabaseUrl)) tags.unshift({ tag: 'link', attrs: { rel: 'preconnect', href: supabaseUrl, crossorigin: '' } as never, injectTo: 'head' })
        return tags
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [leanSupabase(), react(), stampSw(), privacy(), askPack(), earlyLinks()],
  define: { __APP_VERSION__: JSON.stringify(appVersion(log)) },
  // Ask reads its cards from memory in tests (T-244).
  test: { setupFiles: ['src/test/askSetup.ts'] },
})
