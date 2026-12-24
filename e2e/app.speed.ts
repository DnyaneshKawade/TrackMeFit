// Speed check (T-260): the app must feel fast on a cheap Android phone.
// Budgets come from the product playbook and docs/engineering.md section 8.
import { expect, test, type CDPSession, type Page } from '@playwright/test'

/** Lighthouse's "Slow 4G" and a phone CPU 4 times slower than this machine. */
async function slowPhone(page: Page): Promise<CDPSession> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  return cdp
}

/** Starts watching paint, layout shift and slow taps before the page loads. */
async function watch(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { speed: { lcp: number; cls: number; taps: number[] } }
    w.speed = { lcp: 0, cls: 0, taps: [] }
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.speed.lcp = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver((l) =>
      l.getEntries().forEach((e) => {
        const s = e as PerformanceEntry & { value: number; hadRecentInput: boolean }
        if (!s.hadRecentInput) w.speed.cls += s.value
      }),
    ).observe({ type: 'layout-shift', buffered: true })
    // Each tap's time from finger to the next frame on screen (like INP).
    new PerformanceObserver((l) => l.getEntries().forEach((e) => w.speed.taps.push(e.duration))).observe({ type: 'event', durationThreshold: 16, buffered: true } as PerformanceObserverInit)
  })
}

const read = (page: Page) => page.evaluate(() => (window as unknown as { speed: { lcp: number; cls: number; taps: number[] } }).speed)

/** Time from a tap until something appears, in ms. */
async function timeTo(tap: () => Promise<void>, shown: () => Promise<void>) {
  const t0 = Date.now()
  await tap()
  await shown()
  return Date.now() - t0
}

async function signUp(page: Page) {
  await page.getByText('Create account', { exact: true }).first().click()
  await page.getByLabel(/Tracking my own fitness/).check()
  await page.getByLabel('Your name').fill('Asha')
  await page.getByLabel('Email').fill('asha@example.com')
  await page.getByLabel('Password').fill('roti4life')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.getByRole('button', { name: 'Skip setup and start logging' }).click()
  await expect(page.getByRole('region', { name: 'Breakfast' })).toBeVisible()
}

test('1. the first screen paints fast and does not jump on a slow phone', async ({ page }) => {
  await watch(page)
  await slowPhone(page)
  await page.goto('/')
  await expect(page.getByText('Create account', { exact: true }).first()).toBeVisible()
  await page.waitForTimeout(500)
  const s = await read(page)
  console.log(`first paint of main content: ${Math.round(s.lcp)} ms, layout shift: ${s.cls.toFixed(3)}`)
  expect(s.lcp).toBeLessThan(2500)
  expect(s.cls).toBeLessThan(0.1)
})

test('2. taps answer fast, and screens and answers show in time on a slow phone', async ({ page }) => {
  await watch(page)
  await page.goto('/')
  await signUp(page)
  await slowPhone(page)
  // Open each tab once so its code is loaded, as on a phone in daily use.
  for (const t of ['Workouts', 'Progress', 'Today']) await page.getByRole('tab', { name: t }).click()
  await expect(page.getByRole('region', { name: 'Breakfast' })).toBeVisible()

  const tab = await timeTo(() => page.getByRole('tab', { name: 'Workouts' }).click(), () => expect(page.getByRole('tab', { name: 'Workouts', selected: true })).toBeVisible())
  await page.getByRole('tab', { name: 'Today' }).click()
  await page.getByRole('button', { name: 'Ask', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Ask a question' })).toBeVisible()
  await page.getByLabel('Your question').fill('vajan kaise kam kare')
  const answer = await timeTo(() => page.getByRole('button', { name: 'Ask', exact: true }).last().click(), () => expect(page.getByRole('article', { name: 'How do I lose weight?' })).toBeVisible())
  const s = await read(page)
  const worstTap = Math.max(0, ...s.taps)
  console.log(`tab switch: ${tab} ms, Ask answer: ${answer} ms, slowest tap: ${Math.round(worstTap)} ms`)
  expect(tab).toBeLessThan(400)
  expect(answer).toBeLessThan(400)
  expect(worstTap).toBeLessThan(200)
})
