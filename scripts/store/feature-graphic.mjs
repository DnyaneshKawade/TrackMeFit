// Renders the Play Store feature graphic (spec T-224b):
//   node scripts/store/feature-graphic.mjs
//   (or CHROMIUM=/path/to/chromium node scripts/store/feature-graphic.mjs)
// Output: public/store/feature-graphic.png, exactly 1024 x 500.
import { chromium } from '@playwright/test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve, dirname } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
// CHROMIUM may point at a browser already on the machine.
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 })
await page.goto(pathToFileURL(resolve(here, 'feature-graphic.html')).href)
await page.waitForLoadState('networkidle')
await page.screenshot({ path: resolve(here, '../../public/store/feature-graphic.png') })
await browser.close()
