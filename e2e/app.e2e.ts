// The main paths in a real browser (T-054, spec specs/T-054-browser-tests.md).
import { expect, test, type Page } from '@playwright/test'

const EMAIL = 'asha@example.com'
const PASSWORD = 'roti4life'

/** Fails the test on any script error in the page. */
function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

async function createAccount(page: Page) {
  await page.goto('/')
  await page.getByText('Create account', { exact: true }).first().click()
  await page.getByLabel(/Tracking my own fitness/).check()
  await page.getByLabel('Your name').fill('Asha')
  await page.getByLabel('Email').fill(EMAIL)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.getByRole('button', { name: 'Skip setup and start logging' }).click()
}

/** The page never scrolls sideways on a phone. */
async function expectNoSideScroll(page: Page) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(wide).toBeLessThanOrEqual(0)
}

test('creates an account, signs out and signs back in', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  await expect(page.getByText(/, Asha$/)).toBeVisible()
  await page.getByRole('tab', { name: 'Me' }).click()
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await page.getByLabel('Email').fill(EMAIL)
  await page.getByLabel('Password').fill('wrong-pass1')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('Email or password is wrong.')).toBeVisible()
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText(/, Asha$/)).toBeVisible()
  expect(errors).toEqual([])
})

test('logs a roti for lunch and the day adds it up', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  await page.getByRole('button', { name: 'Add food to Lunch' }).click()
  await page.getByLabel('Search foods').fill('roti')
  await page.getByText('Roti / phulka (no ghee)').click()
  await expect(page.getByText('Cooked weight · 40 g')).toBeVisible()
  await page.getByRole('button', { name: 'Add to Lunch' }).click()
  await expect(page.getByText('40 g · 102 calories · P 4 · C 21.6 · F 0.8')).toBeVisible()
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

test('logs a bench press set and saves the workout', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  await page.getByRole('tab', { name: 'Workouts' }).click()
  await page.getByRole('button', { name: 'Start a workout' }).click()
  await page.getByRole('button', { name: 'Empty workout' }).click()
  await page.getByRole('button', { name: '+ Add exercise' }).click()
  await page.getByLabel('Search exercises').fill('bench press')
  await page.getByText('Bench press (barbell)').first().click()
  await page.getByLabel('Bench press (barbell) weight (kg)').fill('40')
  await page.getByLabel('Bench press (barbell) reps', { exact: true }).fill('10')
  await page.getByRole('button', { name: 'Log set' }).click()
  await expect(page.getByText('Set 1: 40 kg × 10')).toBeVisible()
  await expectNoSideScroll(page)
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('heading', { name: 'Workout done. Nice work!' })).toBeVisible()
  await expect(page.getByRole('definition').filter({ hasText: '400 kg' })).toBeVisible()
  expect(errors).toEqual([])
})
