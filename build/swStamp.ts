// Gives the service worker's cache a name tied to this build, so a new deploy
// starts a fresh cache and the old one (with old built files) is deleted.
import { createHash } from 'node:crypto'

const CACHE_LINE = /const CACHE = '[^']*'/

/** Short id that changes whenever any built file name (and so its content) changes. */
export function buildId(fileNames: string[]): string {
  return createHash('sha256').update([...fileNames].sort().join('\n')).digest('hex').slice(0, 10)
}

const SHELL_LINE = /const SHELL = \[\]/

/**
 * The files saved when a version installs (T-299): scripts, styles and
 * Latin fonts, but not big data files, which load only when needed.
 */
export function shellFiles(files: { name: string; bytes: number }[], maxBytes = 500_000): string[] {
  return files
    .filter((f) => /^assets\/.+\.(js|css)$/.test(f.name) || /^assets\/(inter|sora)-latin-wght-normal-[^/]+\.woff2$/.test(f.name))
    .filter((f) => f.bytes <= maxBytes && !/^assets\/(catalogueData|Admin|supabaseAdmin)-/.test(f.name))
    .map((f) => `/${f.name}`)
    .sort()
}

export function stampServiceWorker(source: string, id: string, shell: string[] = []): string {
  if (!CACHE_LINE.test(source)) throw new Error('sw.js has no `const CACHE = …` line to stamp')
  if (!SHELL_LINE.test(source)) throw new Error('sw.js has no `const SHELL = []` line to stamp')
  return source.replace(CACHE_LINE, `const CACHE = 'tmf-${id}'`).replace(SHELL_LINE, `const SHELL = ${JSON.stringify(shell)}`)
}
