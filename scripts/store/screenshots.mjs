// Phone screenshots for the welcome page and the store (spec T-224b, T-284):
//   npx vite --config e2e/vite.config.ts --port 5390   (the test app, no real data)
//   APP=http://localhost:5390 node scripts/store/screenshots.mjs
//   (or CHROMIUM=/path/to/chromium …)
// Output in public/screenshots, each 1080 x 1920 (T-266 added the last three):
//   today, workouts, progress, add-food, workout, ask.
import { chromium } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { resolve, dirname } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const out = (f) => resolve(here, '../../public/screenshots', f)
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
// 360 x 640 at 3x gives 1080 x 1920, the store's phone size.
const page = await browser.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, colorScheme: 'light' })
const shot = async (f) => {
  await page.waitForTimeout(1200)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: out(f) })
}
const day = (n) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d
}
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

await page.goto(process.env.APP ?? 'http://localhost:5390')
await page.getByText('Create account', { exact: true }).first().click({ timeout: 60000 })
await page.getByLabel('Your name').fill('Asha')
await page.getByLabel('Email').fill('asha@example.com')
await page.getByLabel('Password').fill('roti4life')
await page.getByRole('button', { name: 'Create account' }).click()
await page.getByRole('button', { name: 'Skip setup and start logging' }).click()

// Targets and a day of Indian food.
await page.getByRole('button', { name: 'Set your daily targets' }).click()
await page.getByLabel('Calories').fill('1800')
await page.getByLabel('Protein').fill('100')
await page.getByLabel('Fat').fill('60')
await page.getByRole('button', { name: 'Fill carbs from the calories left' }).click()
await page.getByRole('button', { name: 'Save targets' }).click()
for (const [meal, food] of [['Breakfast', 'poha'], ['Lunch', 'dal'], ['Lunch', 'roti']]) {
  await page.getByRole('button', { name: `Add food to ${meal}` }).click()
  await page.getByLabel('Search foods').fill(food)
  await page.getByRole('listitem').getByRole('button').first().click()
  await page.getByRole('button', { name: `Add to ${meal}` }).click()
}
// Clear one-time notes so the picture shows the app itself.
for (const name of ['OK', 'Got it']) {
  const b = page.getByRole('button', { name, exact: true })
  while (await b.count()) await b.first().click()
}
await shot('today.png')

// Searching Indian foods.
await page.getByRole('button', { name: 'Add food to Dinner' }).click()
await page.getByLabel('Search foods').fill('rajma')
await page.getByRole('listitem').first().waitFor()
await shot('add-food.png')
await page.getByRole('button', { name: 'Close', exact: true }).click()

// A ready-made plan.
await page.getByRole('tab', { name: 'Workouts' }).click()
await page.getByRole('button', { name: 'Ready-made plans' }).click()
await page.getByRole('button', { name: /^Use / }).first().click()
await page.getByRole('button', { name: 'Save plan' }).click()
await shot('workouts.png')

// A workout in progress: two sets of the first exercise.
await page.getByRole('button', { name: 'Start a workout' }).first().click()
await page.getByRole('region', { name: 'Start a workout' }).getByRole('button', { name: /next up/ }).first().click()
const logSet = page.getByRole('button', { name: 'Log set' }).first()
for (const [kg, reps] of [['60', '10'], ['60', '9']]) {
  await page.getByLabel(/weight \(kg\)$/).first().fill(kg)
  await page.getByLabel(/ reps$/).first().fill(reps)
  await logSet.click()
}
await page.waitForTimeout(3000)
await shot('workout.png')
await page.getByRole('button', { name: 'Done' }).click()
await page.getByRole('tab', { name: 'Workouts' }).click()

// An answer from Ask, typed in Hinglish.
await page.getByRole('button', { name: 'Ask', exact: true }).click()
await page.getByLabel('Your question').fill('vajan kaise kam kare')
await page.getByRole('button', { name: 'Ask', exact: true }).last().click()
await page.getByRole('article', { name: 'Vajan kaise kam kare?' }).waitFor()
await shot('ask.png')
await page.getByRole('button', { name: 'Close', exact: true }).first().click()

// Weigh-ins over two weeks.
await page.getByRole('tab', { name: 'Progress' }).click()
for (const [n, kg] of [[14, '72.0'], [10, '71.4'], [7, '71.1'], [3, '70.6']]) {
  const d = day(n)
  await page.getByRole('button', { name: 'Missed a day? Add an earlier weight' }).click()
  await page.getByLabel('Day of the weigh-in').fill(iso(d))
  await page.getByLabel(`Weight on ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} (kg)`).fill(kg)
  await page.getByRole('button', { name: 'Save', exact: true }).click()
}
await page.getByLabel('Today’s weight (kg)').fill('70.2')
await page.getByRole('button', { name: 'Save', exact: true }).click()
await shot('progress.png')
await browser.close()
