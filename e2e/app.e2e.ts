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
  // A first day is not a comeback, and days before joining are not rest days.
  await expect(page.getByText('1 of 7 days logged this week.')).toBeVisible()
  await expect(page.getByText(/Welcome back/)).toHaveCount(0)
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
  // The mic sits inside the search box, for exercises and foods (T-240).
  await expect(page.getByRole('button', { name: 'Search by voice' })).toBeVisible()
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
  // Once finished, it stays finished when opened again (T-196).
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(page.getByText('✓ Done')).toBeVisible()
  await page.getByRole('button', { name: /^Workout/ }).click()
  await expect(page.getByRole('timer', { name: 'Workout time' })).toHaveText(/✓ Done$/)
  await expect(page.getByRole('button', { name: 'Done' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Close' }).click()
  expect(errors).toEqual([])
})

test('a new account starts at the right place, then weighs in', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  // Setup was skipped, so it is not ticked as done.
  await expect(page.getByRole('heading', { name: 'First steps: 0 of 5 done' })).toBeVisible()
  await expect(page.getByText('Weigh in once')).toBeVisible()
  await page.getByRole('tab', { name: 'Progress' }).click()
  await page.getByLabel('Today’s weight').fill('62.5')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('62.5 kg').first()).toBeVisible()
  // T-216: join a challenge; today's weigh-in counts at once.
  const challenges = page.getByRole('region', { name: 'Challenges' })
  await challenges.getByRole('button', { name: '+ Join one' }).click()
  await challenges.getByRole('button', { name: 'Join Weigh in 8 times' }).click()
  await expect(challenges.getByRole('progressbar', { name: 'Weigh in 8 times progress' })).toHaveAttribute('aria-valuenow', '1')
  await expectNoSideScroll(page)
  await page.getByRole('tab', { name: 'Today' }).click()
  await expect(page.getByRole('heading', { name: 'First steps: 1 of 5 done' })).toBeVisible()
  expect(errors).toEqual([])
})

test('sets daily targets, takes a suggested meal plan and ticks off food', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  await page.getByRole('button', { name: 'Set your daily targets' }).click()
  await page.getByLabel('Calories').fill('1800')
  await page.getByLabel('Protein').fill('100')
  await page.getByLabel('Fat').fill('60')
  await page.getByRole('button', { name: 'Fill carbs from the calories left' }).click()
  await expect(page.getByLabel('Carbs')).toHaveValue('215')
  await page.getByRole('button', { name: 'Save targets' }).click()
  await expect(page.getByText('0 of 1,800 eaten')).toBeVisible()
  // Targets count as a plan, even with setup skipped.
  await expect(page.getByRole('heading', { name: 'First steps: 1 of 5 done' })).toBeVisible()

  await page.getByRole('button', { name: 'Make a meal plan' }).click()
  await page.getByRole('button', { name: 'Suggest a plan' }).click()
  await page.getByLabel('Your weight today (kg)').fill('62')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Paneer', exact: true }).click()
  await page.getByRole('button', { name: 'Eggs', exact: true }).click()
  // The protein check and the note agree on what the plan added.
  const check = page.getByRole('status', { name: 'Protein check' })
  await expect(check).toHaveText(/^(With these foods|With .+ added,) you can reach your 100 g protein\.$/)
  await expectNoSideScroll(page)
  await page.getByRole('button', { name: 'Use this plan' }).click()

  const plan = page.getByRole('region', { name: 'Your meal plan' })
  await expect(plan).toContainText('0 of')
  await page.getByRole('region', { name: 'Breakfast' }).getByRole('checkbox', { name: 'Ate all of Breakfast' }).check()
  await expect(page.getByRole('region', { name: 'Breakfast' }).getByText(/^\d+ calories$/)).not.toHaveText('0 calories')
  await expect(page.getByRole('checkbox', { name: 'Ate all of Snacks' })).toBeVisible()
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

test('a coach signs up, invites a client and cancels the code', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await page.getByText('Create account', { exact: true }).first().click()
  await page.getByLabel(/A coach/).check()
  await page.getByLabel('Your name').fill('Ravi')
  await page.getByLabel('Email').fill('ravi@example.com')
  await page.getByLabel('Password').fill('lift4life')
  await page.getByRole('button', { name: 'Create account' }).click()
  // Coaches are not asked the setup questions, so those steps are not left open.
  await expect(page.getByRole('heading', { name: 'First steps: 2 of 5 done' })).toBeVisible()
  await page.getByRole('tab', { name: 'Clients' }).click()
  await expect(page.getByRole('heading', { name: 'Your clients (0 of 30)' })).toBeVisible()
  await page.getByRole('button', { name: 'Invite a client' }).click()
  const codes = page.getByRole('list', { name: 'Codes not used yet' })
  await expect(codes.getByRole('listitem')).toHaveCount(1)
  const code = await codes.getByRole('listitem').locator('strong').innerText()
  await expect(page.getByRole('link', { name: 'Share on WhatsApp' })).toHaveAttribute('href', new RegExp(code))
  await expectNoSideScroll(page)
  await page.getByRole('button', { name: `Cancel code ${code}` }).click()
  await expect(page.getByRole('button', { name: `Cancel code ${code}` })).toHaveCount(0)
  expect(errors).toEqual([])
})

/** Signs up and answers all 6 setup steps, up to the plan screen. */
async function answerSetup(page: Page) {
  await page.goto('/')
  await page.getByText('Create account', { exact: true }).first().click()
  await page.getByLabel(/Tracking my own fitness/).check()
  await page.getByLabel('Your name').fill('Asha')
  await page.getByLabel('Email').fill(EMAIL)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  const next = () => page.getByRole('button', { name: 'Next', exact: true }).click()

  // 1. About you
  await page.getByRole('button', { name: 'Female' }).click()
  await page.getByLabel('Date of birth').fill('1995-06-15')
  await page.getByLabel('Height (cm)').fill('160')
  await page.getByLabel('Weight today (kg)').fill('68')
  await next()
  // 2. Health check
  await page.getByRole('button', { name: 'None of these' }).click()
  await next()
  // 3. Training
  await page.getByRole('button', { name: 'Mostly sitting' }).click()
  await page.getByRole('group', { name: 'Workouts a week' }).getByRole('button', { name: '3' }).click()
  await page.getByRole('button', { name: 'New, or under a year' }).click()
  await page.getByRole('button', { name: 'A gym' }).click()
  await next()
  // 4. Goal
  await page.getByRole('button', { name: 'Lose fat', exact: true }).click()
  await page.getByLabel('Target weight (kg, optional)').fill('60')
  await next()
  // 5. Food habits
  await page.getByRole('button', { name: 'Vegetarian', exact: true }).click()
  await page.getByRole('group', { name: 'Do you fast?' }).getByRole('button', { name: 'None' }).click()
  await page.getByRole('group', { name: 'Food allergies' }).getByRole('button', { name: 'None' }).click()
  await page.getByRole('button', { name: 'Once at night' }).click()
  await page.getByRole('button', { name: 'Log my next meal' }).click()
  await next()
  // 6. Usual day
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'More Roti or chapati' }).click()
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'More Dal' }).click()
  await page.getByRole('button', { name: 'More Sabzi' }).click()
  await expect(page.getByRole('status', { name: 'Usual day' })).toContainText('calories')
  await expectNoSideScroll(page)
  await next()

}

test('finishes setup and starts the plan it makes', async ({ page }) => {
  const errors = watchErrors(page)
  await answerSetup(page)

  // 7. The plan: numbers with their reasons, and the protein weight explained.
  const plan = page.getByRole('region', { name: 'Your plan, made for you' })
  await expect(plan).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('At your height that’s 48 to 58 kg.', { exact: false })).toBeVisible()
  await expect(plan.getByText('Protein is 1.4 g per kg of 64 kg. This is your weight at BMI 25, without extra body fat.')).toBeVisible()
  await expect(page.getByText(/That is less than you burn, or some foods were missed\./)).toBeVisible()
  await expectNoSideScroll(page)
  const kcal = await plan.getByRole('definition').first().innerText()
  await page.getByRole('button', { name: 'Start my plan' }).click()

  // Today uses the plan, and setup counts as done.
  await expect(page.getByText(` of ${kcal} eaten`)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'First steps: 2 of 5 done' })).toBeVisible()
  await expect(page.getByText('Weigh in again on another day')).toBeVisible()
  expect(errors).toEqual([])
})

test('takes a suggested training plan and logs its first workout', async ({ page }) => {
  const errors = watchErrors(page)
  await answerSetup(page)
  await page.getByRole('button', { name: 'Start my plan' }).click()
  await page.getByRole('tab', { name: 'Workouts' }).click()
  await page.getByRole('button', { name: 'Suggest a plan' }).click()
  // Made from the setup answers: 3 days, new to lifting, a gym.
  await expect(page.getByRole('heading', { name: 'Full body, 3 days a week' })).toBeVisible()
  await page.getByRole('button', { name: 'Use this plan' }).click()
  await page.getByRole('button', { name: 'Save plan' }).click()
  await expect(page.getByText('Next: Full body A')).toBeVisible()

  await page.getByRole('button', { name: 'Start a workout' }).click()
  await page.getByRole('button', { name: /^Full body A 6 exercises/ }).click()
  for (const reps of ['10', '9']) {
    await page.getByLabel('Back squat weight (kg)').fill('40')
    await page.getByLabel('Back squat reps', { exact: true }).fill(reps)
    await page.getByRole('region', { name: 'Back squat' }).getByRole('button', { name: 'Log set' }).click()
  }
  await expect(page.getByText('Set 2: 40 kg × 9')).toBeVisible()
  await expectNoSideScroll(page)
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('heading', { name: 'Workout done. Nice work!' })).toBeVisible()
  await expect(page.getByRole('definition').filter({ hasText: '760 kg' })).toBeVisible()
  expect(errors).toEqual([])
})

test('weighs in for today and an earlier day, and adds a waist size', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  await page.getByRole('tab', { name: 'Progress' }).click()
  const earlier = new Date()
  earlier.setDate(earlier.getDate() - 3)
  const iso = `${earlier.getFullYear()}-${String(earlier.getMonth() + 1).padStart(2, '0')}-${String(earlier.getDate()).padStart(2, '0')}`
  const label = earlier.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  await page.getByRole('button', { name: 'Missed a day? Add an earlier weight' }).click()
  await page.getByLabel('Day of the weigh-in').fill(iso)
  await page.getByLabel(`Weight on ${label} (kg)`).fill('68.4')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByLabel('Today’s weight (kg)').fill('68')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  const recent = page.getByRole('region', { name: 'Recent weigh-ins' })
  await expect(recent.getByRole('listitem')).toHaveCount(2)
  await expect(recent.getByRole('listitem').nth(1)).toContainText(`${label}68.4 kg`)
  await page.getByRole('region', { name: 'Measurements' }).getByRole('button', { name: 'Add' }).click()
  await page.getByLabel('Waist (cm)').fill('82')
  await page.getByRole('button', { name: 'Save measurements' }).click()
  await expect(page.getByRole('region', { name: 'Measurements' }).getByText('82 cm')).toBeVisible()
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

test('after skipping setup, Your details asks for the missing answers before suggesting', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  await page.getByRole('tab', { name: 'Me' }).click()
  await page.getByRole('button', { name: 'See and change your details' }).click()
  const suggestions = page.getByRole('region', { name: 'Suggestions' })
  await expect(suggestions).toContainText('Suggestions need a few more answers first: sex, height, weight, normal day, workouts a week.')
  await expect(suggestions.getByRole('button', { name: 'Suggest targets and meals' })).toHaveCount(0)

  await suggestions.getByRole('button', { name: 'Add the missing answers' }).click()
  await page.getByRole('button', { name: 'Female' }).click()
  await page.getByLabel('Height (cm)').fill('160')
  await page.getByLabel('Weight today (kg)').fill('68')
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await page.getByRole('button', { name: 'Mostly sitting' }).click()
  await page.getByRole('group', { name: 'Workouts a week' }).getByRole('button', { name: '3' }).click()
  await page.getByRole('button', { name: 'New, or under a year' }).click()
  await page.getByRole('button', { name: 'Home, with dumbbells' }).click()
  await page.getByRole('button', { name: 'Save and close' }).click()

  await suggestions.getByRole('button', { name: 'Suggest targets and meals' }).click()
  const plan = page.getByRole('region', { name: 'Your plan, made for you' })
  await expect(plan).toBeVisible()
  await expect(page.getByRole('main')).not.toContainText('NaN')
  expect(errors).toEqual([])
})

test('finds a misspelt dish, makes a new food, quick adds, changes and undoes a removal', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  const lunch = page.getByRole('region', { name: 'Lunch' })
  const dinner = page.getByRole('region', { name: 'Dinner' })

  // A typo still finds the dish.
  await page.getByRole('button', { name: 'Add food to Lunch' }).click()
  await page.getByLabel('Search foods').fill('chiken curry')
  await expect(page.getByRole('region', { name: 'Add food to Lunch' }).getByRole('listitem').first()).toContainText('Chicken curry (home style)')
  // Paneer dishes use a similar cheese for now, so they are not "Checked" (T-031a).
  await page.getByLabel('Search foods').fill('paneer tikka')
  const tikka = page.getByRole('region', { name: 'Add food to Lunch' }).getByRole('listitem').first()
  await expect(tikka).toContainText('Paneer tikka (tandoor)')
  await expect(tikka).not.toContainText('Checked')
  await tikka.getByRole('button').click()
  await expect(page.getByText('A close guess. Paneer numbers come from a similar food for now.')).toBeVisible()
  await page.getByRole('button', { name: /Back/ }).first().click()

  // A food from a label, saved and logged.
  await page.getByRole('button', { name: 'New food' }).click()
  await page.getByLabel('Name').fill('Masala oats')
  await page.getByLabel('Brand (optional)').fill('Saffola')
  await page.getByLabel('Calories per 100 g').fill('380')
  await page.getByLabel('Protein (g)').fill('12')
  await page.getByLabel('Carbs (g)').fill('62')
  await page.getByLabel('Fat (g)').fill('9')
  await page.getByRole('button', { name: 'Save and log it' }).click()
  await page.getByRole('button', { name: 'Add to Lunch' }).click()
  await expect(lunch.getByText('Masala oats (Saffola)')).toBeVisible()

  // Change its amount: the numbers follow.
  await page.getByRole('button', { name: 'Change Masala oats (Saffola)' }).click()
  await page.getByLabel('Amount (g)').fill('50')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(lunch.getByText('50 g · 190 calories · P 6 · C 31 · F 4.5')).toBeVisible()

  // A quick add with calories only.
  await page.getByRole('button', { name: 'Add food to Dinner' }).click()
  await page.getByRole('button', { name: 'Quick add' }).click()
  await page.getByLabel('What was it? (optional)').fill('Hotel thali')
  await page.getByLabel('Calories').fill('850')
  await page.getByRole('button', { name: 'Add to Dinner' }).click()
  await expect(dinner.getByText('Hotel thali')).toBeVisible()

  // Removed by mistake, then put back.
  await page.getByRole('button', { name: 'Remove Hotel thali' }).click()
  await expect(dinner.getByText('Hotel thali')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(dinner.getByText('Quick add · 850 calories · P 0 · C 0 · F 0')).toBeVisible()
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

test('makes a recipe from raw foods, logs a serving, and boiled dal is weighed as eaten', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  await page.getByRole('button', { name: 'Add food to Dinner' }).click()
  // Boiled dal says "Cooked weight", not "Weigh it raw".
  await page.getByLabel('Search foods').fill('toor dal boiled')
  await page.getByRole('button', { name: /^Toor dal \(pigeon peas\), boiled/ }).click()
  await expect(page.getByText(/Cooked weight/)).toBeVisible()
  await page.getByRole('button', { name: '← Back to search' }).click()

  await page.getByRole('button', { name: 'New recipe' }).click()
  await page.getByLabel('Recipe name').fill('Mom dal')
  const recipe = page.getByRole('form', { name: 'New recipe' })
  await page.getByLabel('Add an ingredient').fill('toor dal')
  // A recipe is weighed raw, so dry toor dal comes before a dal packet.
  await expect(recipe.getByRole('listitem').first()).toContainText('Toor dal (pigeon peas), dry')
  await recipe.getByRole('button', { name: /^Toor dal \(pigeon peas\), dry/ }).click()
  await page.getByLabel('Toor dal (pigeon peas), dry grams').fill('100')
  await page.getByLabel('Add an ingredient').fill('ghee')
  await recipe.getByRole('button', { name: /^Ghee \(clarified butter\)/ }).click()
  await page.getByLabel('Ghee (clarified butter) grams').fill('10')
  await page.getByLabel('Cooked weight (g, optional)').fill('400')
  await page.getByLabel('Servings (optional)').fill('4')
  await expect(page.getByRole('status', { name: 'Recipe values' })).toHaveText('108 calories and 5.4 g protein per 100 g; one serving is 100 g.')
  await page.getByRole('button', { name: 'Save and log it' }).click()
  await page.getByRole('button', { name: 'Add to Dinner' }).click()
  await expect(page.getByRole('region', { name: 'Dinner' }).getByText('Mom dal')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Dinner' }).getByText(/100 g · 108 calories/)).toBeVisible()
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

test('copies yesterday’s breakfast in one tap, and swaps paneer for tofu in the meal plan', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  // Log poha yesterday, then copy it to today.
  await page.getByRole('button', { name: 'Previous day' }).click()
  await page.getByRole('button', { name: 'Add food to Breakfast' }).click()
  await page.getByLabel('Search foods').fill('poha')
  await page.getByRole('button', { name: /^Poha/ }).first().click()
  await page.getByRole('button', { name: 'Add to Breakfast' }).click()
  await page.getByRole('button', { name: 'Next day' }).click()
  const breakfast = page.getByRole('region', { name: 'Breakfast' })
  await expect(breakfast).toContainText('1 food · 337 calories')
  await page.getByRole('button', { name: 'Copy from yesterday for Breakfast' }).click()
  await expect(breakfast.getByText('Poha', { exact: true })).toBeVisible()
  await expect(breakfast.getByText('337 calories', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copy from yesterday for Breakfast' })).toHaveCount(0)

  // A plan with paneer; swap it for tofu with the same protein.
  await page.getByRole('button', { name: 'Set your daily targets' }).click()
  await page.getByLabel('Calories').fill('1800')
  await page.getByLabel('Protein').fill('100')
  await page.getByLabel('Fat').fill('60')
  await page.getByRole('button', { name: 'Fill carbs from the calories left' }).click()
  await page.getByRole('button', { name: 'Save targets' }).click()
  await page.getByRole('button', { name: 'Make a meal plan' }).click()
  await page.getByRole('button', { name: 'Suggest a plan' }).click()
  await page.getByLabel('Your weight today (kg)').fill('62')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Paneer', exact: true }).click()
  await page.getByRole('button', { name: 'Use this plan' }).click()
  await page.getByRole('button', { name: 'Change plan' }).click()
  const editor = page.getByRole('region', { name: 'Change your meal plan' })
  const swap = editor.getByRole('combobox', { name: /^Swap Paneer at / }).first()
  const meal = ((await swap.getAttribute('aria-label')) ?? '').replace('Swap Paneer at ', '')
  await swap.selectOption('Tofu')
  await expect(editor.getByText(/Swapped in for paneer\./).first()).toBeVisible()
  await expect(editor.getByLabel(`Tofu grams at ${meal}`)).toBeVisible()
  await editor.getByRole('button', { name: 'Save plan' }).click()
  await expect(page.getByRole('region', { name: 'Your meal plan' })).toContainText('103 g protein')
  const mealName = meal === 'Snack' ? 'Snacks' : meal
  await expect(page.getByRole('region', { name: mealName }).getByText('Tofu', { exact: true })).toBeVisible()
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

test('logs yesterday’s workout late, fixes a set, and today’s workout starts from last time', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  await page.getByRole('tab', { name: 'Workouts' }).click()
  // Yesterday's workout, logged late.
  const yesterday = await page.evaluate(() => {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
  await page.getByRole('button', { name: 'Start a workout' }).click()
  await page.getByLabel('Workout date').fill(yesterday)
  await page.getByRole('button', { name: 'Empty workout' }).click()
  await page.getByRole('button', { name: '+ Add exercise' }).click()
  await page.getByLabel('Search exercises').fill('bench press')
  await page.getByText('Bench press (barbell)').first().click()
  await page.getByLabel('Bench press (barbell) weight (kg)').fill('40')
  await page.getByLabel('Bench press (barbell) reps', { exact: true }).fill('10')
  await page.getByRole('button', { name: 'Log set' }).click()
  await page.getByRole('button', { name: 'Log set' }).click()
  // The first set was really 45 kg.
  await page.getByRole('button', { name: 'Change set 1 of Bench press (barbell)' }).click()
  await page.getByLabel('Bench press (barbell) weight (kg)').fill('45')
  await page.getByRole('button', { name: 'Save change' }).click()
  await expect(page.getByText('Set 1: 45 kg × 10')).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()
  // A workout for an earlier day saves straight away and leaves today empty.
  await expect(page.getByText('No workout yet today. Ready when you are.')).toBeVisible()

  // The calendar shows it, and today's bench press starts from last time.
  await page.getByRole('button', { name: 'Records and progress' }).click()
  await expect(page.getByRole('region', { name: 'Workout calendar' })).toContainText(/1 workout in /)
  await page.getByRole('region', { name: 'Records and progress' }).getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'Start a workout' }).click()
  await page.getByRole('button', { name: 'Empty workout' }).click()
  await page.getByRole('button', { name: '+ Add exercise' }).click()
  await page.getByLabel('Search exercises').fill('bench press')
  await page.getByText('Bench press (barbell)').first().click()
  await expect(page.getByText(/^Last time: /)).toBeVisible()
  await expect(page.getByLabel('Bench press (barbell) weight (kg)')).not.toHaveValue('')
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

/** Signs out from the Me tab. */
async function signOut(page: Page) {
  await page.getByRole('tab', { name: 'Me' }).click()
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
}

async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

const COACH = { email: 'ravi@example.com', password: 'lift4life' }

/** Coach Ravi makes a code and signs out; Asha signs up, runs `before`,
 * then joins Ravi with the code. Asha stays signed in. */
async function linkCoachAndClient(page: Page, before: () => Promise<void> = async () => {}) {
  await page.goto('/')
  await page.getByText('Create account', { exact: true }).first().click()
  await page.getByLabel(/A coach/).check()
  await page.getByLabel('Your name').fill('Ravi')
  await page.getByLabel('Email').fill(COACH.email)
  await page.getByLabel('Password').fill(COACH.password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.getByRole('tab', { name: 'Clients' }).click()
  await page.getByRole('button', { name: 'Invite a client' }).click()
  const code = await page.getByRole('list', { name: 'Codes not used yet' }).getByRole('listitem').first().locator('strong').innerText()
  await signOut(page)

  await page.getByText('Create account', { exact: true }).first().click()
  await page.getByLabel(/Tracking my own fitness/).check()
  await page.getByLabel('Your name').fill('Asha')
  await page.getByLabel('Email').fill(EMAIL)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  // A new account opens on Today's setup, whatever tab the last person used (T-284).
  await page.getByRole('button', { name: 'Skip setup and start logging' }).click()
  await before()
  await page.getByRole('tab', { name: 'Progress' }).click()
  await page.getByLabel('Coach code').fill(code)
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Share with Ravi' }).click()
  await expect(page.getByText(/^You’re working with Ravi\./)).toBeVisible()
}

test('a client joins a coach by code; the coach sees their food and sets targets they then see', async ({ page }) => {
  const errors = watchErrors(page)
  await linkCoachAndClient(page, async () => {
    await page.getByRole('button', { name: 'Add food to Breakfast' }).click()
    await page.getByLabel('Search foods').fill('poha')
    await page.getByRole('button', { name: /^Poha/ }).first().click()
    await page.getByRole('button', { name: 'Add to Breakfast' }).click()
  })
  await signOut(page)

  // The coach sees today's breakfast and sets targets.
  await signIn(page, COACH.email, COACH.password)
  await page.getByRole('tab', { name: 'Clients' }).click()
  await expect(page.getByRole('heading', { name: 'Your clients (1 of 30)' })).toBeVisible()
  await page.getByRole('button', { name: 'Open Asha' }).click()
  await expect(page.getByRole('heading', { name: 'Asha', level: 2 })).toBeVisible()
  // Today's breakfast shows in the coach's food stats, in words about Asha.
  const stats = page.getByRole('region', { name: 'Food stats' })
  await expect(stats.getByRole('region', { name: 'Most logged foods' })).toContainText('Poha')
  await expect(stats).toContainText('The line is Asha’s calorie target.')
  await expect(stats.getByText('Set Asha’s daily targets to see days on target.')).toBeVisible()
  await page.getByRole('region', { name: 'Targets' }).getByRole('button', { name: 'Set targets' }).click()
  const form = page.getByRole('region', { name: 'Targets' })
  await form.getByRole('textbox', { name: 'Calories' }).fill('1700')
  await form.getByRole('textbox', { name: 'Protein' }).fill('100')
  await form.getByRole('textbox', { name: 'Carbs' }).fill('200')
  await form.getByRole('textbox', { name: 'Fat' }).fill('55')
  await form.getByRole('button', { name: 'Save targets' }).click()
  await expect(page.getByRole('region', { name: 'Targets' })).toContainText(/1700 calories, 100 g protein, 200 g carbs, 55 g fat/)
  await expectNoSideScroll(page)
  await signOut(page)

  // The client sees the coach's targets on the food log.
  await signIn(page, EMAIL, PASSWORD)
  await page.getByRole('tab', { name: 'Today' }).click()
  await expect(page.getByText(/of 1,?700/).first()).toBeVisible()
  expect(errors).toEqual([])
})

test('the coach answers a weekly check-in and makes a workout plan the client then sees', async ({ page }) => {
  const errors = watchErrors(page)
  await linkCoachAndClient(page)
  // Asha sends this week's check-in.
  const checkIn = page.getByRole('region', { name: 'Weekly check' })
  await checkIn.getByRole('button', { name: 'Start' }).click()
  for (const q of ['Energy', 'Sleep', 'Mood', 'Sticking to your food plan', 'Training', 'Feeling full'])
    await checkIn.getByRole('group', { name: q }).getByRole('button', { name: '4' }).click()
  await checkIn.getByLabel('Anything you need from your coach?').fill('Can I swap rice for roti?')
  await checkIn.getByRole('button', { name: 'Send check-in' }).click()
  await expect(checkIn.getByText('Sent to your coach for this week.')).toBeVisible()
  // The app's coach also gives one change for the week (T-230).
  await expect(checkIn.getByRole('article', { name: 'This week’s change' })).toBeVisible()
  await signOut(page)

  // Ravi replies and makes a plan for Asha.
  await signIn(page, COACH.email, COACH.password)
  await page.getByRole('tab', { name: 'Clients' }).click()
  await page.getByRole('button', { name: 'Open Asha' }).click()
  const week = page.getByRole('region', { name: 'Check-ins' }).getByRole('article').first()
  await expect(week).toContainText('Can I swap rice for roti?')
  await week.getByLabel('Reply to Asha').fill('Yes, two rotis.')
  await week.getByRole('button', { name: 'Send reply' }).click()
  await expect(week.getByText('Yes, two rotis.')).toBeVisible()
  await page.getByRole('region', { name: 'Workout plans' }).getByRole('button', { name: '+ New plan' }).click()
  await page.getByLabel('Plan name').fill('Full body')
  await page.getByLabel('Day 1 name').fill('Day A')
  await page.getByRole('button', { name: '+ Add exercise' }).click()
  await page.getByLabel('Search exercises').fill('back squat')
  await page.getByRole('button', { name: /Back squat/ }).first().click()
  await page.getByRole('button', { name: 'Save plan' }).click()
  await expect(page.getByRole('region', { name: 'Workout plans' })).toContainText('Full body')
  await expectNoSideScroll(page)
  await signOut(page)

  // Asha reads the reply and finds the plan in Workouts.
  await signIn(page, EMAIL, PASSWORD)
  await page.getByRole('tab', { name: 'Progress' }).click()
  await expect(page.getByText('Yes, two rotis.')).toBeVisible()
  await page.getByRole('tab', { name: 'Workouts' }).click()
  await expect(page.getByText('Full body').first()).toBeVisible()
  expect(errors).toEqual([])
})

test('the coach suggests a meal plan in words about the client, and the client sees it on Today', async ({ page }) => {
  const errors = watchErrors(page)
  await linkCoachAndClient(page)
  await signOut(page)

  // Ravi sets targets, then has a plan suggested for Asha.
  await signIn(page, COACH.email, COACH.password)
  await page.getByRole('tab', { name: 'Clients' }).click()
  await page.getByRole('button', { name: 'Open Asha' }).click()
  const targets = page.getByRole('region', { name: 'Targets' })
  await targets.getByRole('button', { name: 'Set targets' }).click()
  await targets.getByRole('textbox', { name: 'Calories' }).fill('1700')
  await targets.getByRole('textbox', { name: 'Protein' }).fill('100')
  await targets.getByRole('textbox', { name: 'Carbs' }).fill('200')
  await targets.getByRole('textbox', { name: 'Fat' }).fill('55')
  await targets.getByRole('button', { name: 'Save targets' }).click()
  await page.getByRole('button', { name: 'Make a meal plan' }).click()
  await expect(page.getByRole('button', { name: 'Build Asha’s plan' })).toBeVisible()
  await expect(page.getByText('Pick protein foods Asha likes.', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Suggest a plan' }).click()
  await page.getByLabel('Asha’s weight today (kg)').fill('62')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('heading', { name: 'Which protein foods does Asha like?' })).toBeVisible()
  await page.getByRole('button', { name: 'Paneer', exact: true }).click()
  await page.getByRole('button', { name: 'Eggs', exact: true }).click()
  await expect(page.getByRole('status', { name: 'Protein check' })).toHaveText(/(Asha can reach 100 g protein|of Asha’s 100 g protein)/)
  await expectNoSideScroll(page)
  await page.getByRole('button', { name: 'Use this plan' }).click()
  await expect(page.getByRole('region', { name: 'Meal plan' })).toContainText('Set by you')
  // Changing the plan, the check is about Asha's targets too.
  await page.getByRole('button', { name: 'Change meal plan' }).click()
  await expect(page.getByRole('status', { name: 'Plan check' })).toContainText('Asha’s target')
  await page.getByRole('button', { name: 'Cancel' }).first().click()
  await signOut(page)

  // Asha finds Ravi's plan on the food log and ticks off breakfast.
  await signIn(page, EMAIL, PASSWORD)
  await page.getByRole('tab', { name: 'Today' }).click()
  await expect(page.getByRole('region', { name: 'Your meal plan' })).toContainText('0 of')
  await page.getByRole('region', { name: 'Breakfast' }).getByRole('checkbox', { name: 'Ate all of Breakfast' }).check()
  await expect(page.getByRole('region', { name: 'Breakfast' }).getByText(/^\d+ calories$/)).not.toHaveText('0 calories')
  expect(errors).toEqual([])
})

test('a friend follows by code, is allowed, and sees the workout; no one can follow their own code', async ({ page }) => {
  const errors = watchErrors(page)
  // Asha logs a workout and notes her friend code.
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
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('heading', { name: 'Workout done. Nice work!' })).toBeVisible()
  await page.getByRole('tab', { name: 'Today' }).click()
  await page.getByRole('tab', { name: 'Workouts' }).click()
  await page.getByRole('button', { name: 'Friends' }).click()
  // The code shows "…" while it loads; wait for the real one before reading it.
  const codeBox = page.getByRole('region', { name: 'Your friend code' }).locator('.friend-code')
  await expect(codeBox).toHaveText(/^[A-Z0-9]{8,12}$/)
  const code = await codeBox.innerText()
  // Her own code is refused.
  await page.getByRole('textbox', { name: 'Friend code' }).fill(code)
  await page.getByRole('button', { name: 'Ask to follow' }).click()
  await expect(page.getByRole('alert')).toHaveText('This is your own code.')
  await page.getByRole('button', { name: 'Close' }).click()
  await signOut(page)

  // Ravi signs up and asks to follow Asha.
  await page.getByText('Create account', { exact: true }).first().click()
  await page.getByLabel(/Tracking my own fitness/).check()
  await page.getByLabel('Your name').fill('Ravi')
  await page.getByLabel('Email').fill('ravi@example.com')
  await page.getByLabel('Password').fill('lift4life')
  await page.getByRole('button', { name: 'Create account' }).click()
  // A new account opens on Today's setup, whatever tab the last person used (T-284).
  await page.getByRole('button', { name: 'Skip setup and start logging' }).click()
  await page.getByRole('tab', { name: 'Workouts' }).click()
  await page.getByRole('button', { name: 'Friends' }).click()
  await page.getByRole('textbox', { name: 'Friend code' }).fill(code.toLowerCase())
  await page.getByRole('button', { name: 'Ask to follow' }).click()
  await expect(page.getByRole('status')).toHaveText('Asked. You will see their workouts once they allow it.')
  await expect(page.getByRole('region', { name: 'You follow' })).toContainText('Asha · waiting for them to allow')
  await expectNoSideScroll(page)
  await page.getByRole('button', { name: 'Close' }).click()
  await signOut(page)

  // Asha allows Ravi.
  await signIn(page, EMAIL, PASSWORD)
  await page.getByRole('tab', { name: 'Workouts' }).click()
  await page.getByRole('button', { name: 'Friends' }).click()
  await page.getByRole('button', { name: 'Allow Ravi' }).click()
  await expect(page.getByRole('status')).toHaveText('Ravi can now see your workouts.')
  await expect(page.getByRole('region', { name: 'Follow you' })).toContainText('Ravi')
  await page.getByRole('button', { name: 'Close' }).click()
  await signOut(page)

  // Ravi now sees Asha's bench press.
  await signIn(page, 'ravi@example.com', 'lift4life')
  await page.getByRole('tab', { name: 'Workouts' }).click()
  await page.getByRole('button', { name: 'Friends' }).click()
  await page.getByRole('region', { name: 'You follow' }).getByRole('button', { name: 'Asha', exact: true }).click()
  const theirs = page.getByRole('region', { name: 'Asha’s workouts' })
  await expect(theirs).toContainText('Bench press (barbell)')
  await expect(theirs).toContainText('40 kg')
  await expectNoSideScroll(page)
  // T-215: the feed shows Asha's workout, and Ravi cheers it.
  await page.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'Friends' }).click()
  const feed = page.getByRole('region', { name: 'Friends’ workouts' })
  await expect(feed).toContainText('Asha did')
  await feed.getByRole('button', { name: 'Cheer Asha’s workout' }).click()
  await expect(feed.getByRole('button', { name: 'Cheer Asha’s workout' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Close' }).click()
  await signOut(page)
  await signIn(page, EMAIL, PASSWORD)
  await page.getByRole('tab', { name: 'Workouts' }).click()
  await page.getByRole('button', { name: 'Friends' }).click()
  await expect(page.getByRole('region', { name: 'Cheers for you' })).toContainText('Ravi cheered your')
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

test('a client and coach message each other; the coach sees the new message on the client list', async ({ page }) => {
  const errors = watchErrors(page)
  await linkCoachAndClient(page)
  // Asha writes to Ravi from Progress.
  await page.getByRole('tab', { name: 'Progress' }).click()
  const mine = page.getByRole('region', { name: 'Messages' })
  await mine.getByLabel('Message to Ravi').fill('Can I eat out on Sunday?')
  await mine.getByRole('button', { name: 'Send' }).click()
  await expect(mine.getByText('Can I eat out on Sunday?')).toBeVisible()
  await signOut(page)

  // Ravi sees one new message, reads it and replies.
  await signIn(page, COACH.email, COACH.password)
  await page.getByRole('tab', { name: 'Clients' }).click()
  await expect(page.getByText('1 new message')).toBeVisible()
  await page.getByRole('button', { name: 'Open Asha' }).click()
  const chat = page.getByRole('region', { name: 'Messages' })
  await expect(chat.getByText('Can I eat out on Sunday?')).toBeVisible()
  await chat.getByLabel('Message to Asha').fill('Yes. Pick dal and roti.')
  await chat.getByRole('button', { name: 'Send' }).click()
  await expect(chat.getByText('Yes. Pick dal and roti.')).toBeVisible()
  await expectNoSideScroll(page)
  await page.getByRole('button', { name: 'All clients' }).click()
  await expect(page.getByText('1 new message')).toHaveCount(0)
  await signOut(page)

  // Asha sees the reply, and that Ravi saw her message.
  await signIn(page, EMAIL, PASSWORD)
  await page.getByRole('tab', { name: 'Progress' }).click()
  const back = page.getByRole('region', { name: 'Messages' })
  await expect(back.getByText('Yes. Pick dal and roti.')).toBeVisible()
  await expect(back.getByText(/Seen/)).toBeVisible()
  expect(errors).toEqual([])
})

test('gym weights in lb, then back to kg; an empty workout closed at once does not count', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  await page.getByRole('tab', { name: 'Me' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'lb', exact: true }).click()
  await page.getByRole('tab', { name: 'Workouts' }).click()
  // Opened and closed with nothing logged: it is dropped.
  await page.getByRole('button', { name: 'Start a workout' }).click()
  await page.getByRole('button', { name: 'Empty workout' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('button', { name: 'Start a workout' })).toBeVisible()
  await expect(page.getByRole('button', { name: /sets? logged/ })).toHaveCount(0)
  // A real workout in lb.
  await page.getByRole('button', { name: 'Start a workout' }).click()
  await page.getByRole('button', { name: 'Empty workout' }).click()
  await page.getByRole('button', { name: '+ Add exercise' }).click()
  await page.getByLabel('Search exercises').fill('bench press')
  await page.getByText('Bench press (barbell)').first().click()
  await page.getByLabel('Bench press (barbell) weight (lb)').fill('88')
  await page.getByLabel('Bench press (barbell) reps', { exact: true }).fill('10')
  await page.getByRole('button', { name: 'Log set' }).click()
  await expect(page.getByText('Set 1: 88 lb × 10')).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('heading', { name: 'Workout done. Nice work!' })).toBeVisible()
  // Back to kg: the old set shows in kg.
  await page.getByRole('tab', { name: 'Me' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'kg', exact: true }).click()
  await page.getByRole('tab', { name: 'Workouts' }).click()
  await page.getByRole('button', { name: /1 sets? logged/ }).click()
  await expect(page.getByText('Set 1: 39.92 kg × 10')).toBeVisible()
  expect(errors).toEqual([])
})

test('brings in weights from another app’s table and shows the trend', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  await page.getByRole('tab', { name: 'Progress' }).click()
  await page.getByRole('button', { name: 'Bring in weights from another app' }).click()
  const table = 'Date,Weight\n2026-10-01,70.2\n2026-10-08,69.6\n2026-10-15,abc\n'
  await page.getByLabel('Table file').setInputFiles({ name: 'weights.csv', mimeType: 'text/csv', buffer: Buffer.from(table) })
  const found = page.getByRole('region', { name: 'Bring in weights' })
  await expect(found).toContainText('Found 2 new weights, from 1 Oct 2026 to 8 Oct 2026.')
  await expect(found).toContainText('1 row was left out')
  await page.getByRole('button', { name: 'Bring them in' }).click()
  await expect(page.getByText('Brought in 2 weights.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Recent weigh-ins' }).getByText('69.6 kg', { exact: true })).toBeVisible()
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

test('Me shows My report with no raw download, and asks for a summary once', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  await page.getByRole('tab', { name: 'Me' }).click()
  await page.getByRole('button', { name: 'Your data and privacy' }).click()
  const report = page.getByRole('region', { name: 'My report' })
  await expect(report.getByText('No food logged in this time.')).toBeVisible()
  await report.getByRole('button', { name: 'All time' }).click()
  await expect(report.getByRole('button', { name: 'Save as PDF' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download my data' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Send me a summary of my data' }).click()
  await expect(page.getByRole('list', { name: 'My requests' })).toContainText('Please send me a summary of my data.')
  await expect(page.getByRole('button', { name: 'Send me a summary of my data' })).toBeDisabled()
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

test('smart search reads wishes, and a meal typed in one line is logged', async ({ page }) => {
  const errors = watchErrors(page)
  await createAccount(page)
  await page.getByRole('button', { name: 'Add food to Lunch' }).click()
  const sheet = page.getByRole('region', { name: 'Add food to Lunch' })
  await page.getByLabel('Search foods').fill('veg high protein under 250 calories')
  await expect(sheet.getByRole('note')).toHaveText('Showing veg, high protein, up to 250 calories.')
  await expect(sheet.getByRole('listitem').first()).toContainText('g protein')
  await page.getByLabel('Search foods').fill('2 roti, 1 katori dal')
  await sheet.getByRole('button', { name: 'Add as one meal: 2 foods' }).click()
  await expect(page.getByRole('region', { name: 'Your meal' })).toContainText('2 × ')
  await page.getByRole('button', { name: /^Add 2 foods to Lunch/ }).click()
  await expect(page.getByRole('region', { name: 'Lunch' }).getByRole('listitem')).toHaveCount(2)
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

test('Coach Today: the coach sends a ready message in one tap and reviews the week (T-286)', async ({ page }) => {
  const errors = watchErrors(page)
  await linkCoachAndClient(page)
  await signOut(page)
  await signIn(page, COACH.email, COACH.password)
  await page.getByRole('tab', { name: 'Clients' }).click()
  const today = page.getByRole('region', { name: 'Today' })
  const row = today.getByRole('listitem', { name: /^Asha: / })
  await expect(row).toContainText('Hi Asha')
  await row.getByRole('button', { name: 'Send to Asha' }).click()
  await expect(row.getByRole('status')).toHaveText('Sent ✓')
  await page.getByRole('button', { name: 'Open Asha' }).click()
  await expect(page.getByRole('region', { name: 'This week' }).getByRole('listitem')).toHaveCount(5)
  await expect(page.getByRole('group', { name: 'Quick replies' }).getByRole('button')).not.toHaveCount(0)
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

test('Coach pages use two columns on a laptop (T-291)', async ({ page }) => {
  const errors = watchErrors(page)
  await linkCoachAndClient(page)
  await signOut(page)
  await signIn(page, COACH.email, COACH.password)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.getByRole('tab', { name: 'Clients' }).click()
  const main = page.locator('main.clients')
  await expect(main).toBeVisible()
  expect((await main.boundingBox())!.width).toBeGreaterThan(900)
  const cols = await main.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)
  expect(cols).toBe(2)
  await page.getByRole('button', { name: 'Open Asha' }).click()
  await expect(page.getByRole('region', { name: 'This week' })).toBeVisible()
  // Sections sit in two columns, side by side.
  const lefts = await page.locator('main.clients > section').evaluateAll((els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().left)))])
  expect(lefts.length).toBe(2)
  expect(Math.abs(lefts[0] - lefts[1])).toBeGreaterThan(300)
  await expectNoSideScroll(page)
  expect(errors).toEqual([])
})

// T-297, T-298: every button in setup and on the main tabs has readable
// words, in day and night (white on white was a bug twice).
async function unreadableButtons(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    type C = { r: number; g: number; b: number; a: number }
    const parse = (c: string): C | null => {
      const m = c.match(/[\d.]+/g)
      if (!m) return null
      const [r, g, b, a = 1] = m.map(Number)
      return { r, g, b, a }
    }
    const bgOf = (start: Element) => {
      const layers: C[] = []
      for (let el: Element | null = start; el; el = el.parentElement) {
        const c = parse(getComputedStyle(el).backgroundColor)
        if (c && c.a > 0) {
          layers.push(c)
          if (c.a >= 0.99) break
        }
      }
      let out = { r: 255, g: 255, b: 255 }
      for (const l of layers.reverse()) out = { r: l.r * l.a + out.r * (1 - l.a), g: l.g * l.a + out.g * (1 - l.a), b: l.b * l.a + out.b * (1 - l.a) }
      return out
    }
    const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
    }
    const bad: string[] = []
    for (const el of document.querySelectorAll<HTMLElement>('button, a, [role=button], [role=tab]')) {
      const text = el.textContent?.trim()
      if (!text || !el.offsetParent || (el as HTMLButtonElement).disabled) continue
      const fg = lum(parse(getComputedStyle(el).color)!)
      const bg = lum(bgOf(el))
      const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
      if (ratio < 3) bad.push(`${text.slice(0, 30)} (${ratio.toFixed(1)})`)
    }
    return bad
  })
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`every button in setup and the tabs is readable (${colorScheme})`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.emulateMedia({ colorScheme })
    await page.goto('/')
    await page.getByText('Create account', { exact: true }).first().click()
    await page.getByLabel(/Tracking my own fitness/).check()
    await page.getByLabel('Your name').fill('Asha')
    await page.getByLabel('Email').fill(EMAIL)
    await page.getByLabel('Password').fill(PASSWORD)
    await page.getByRole('button', { name: 'Create account' }).click()
    const bad: string[] = []
    const note = async (where: string) => bad.push(...(await unreadableButtons(page)).map((b) => `${where}: ${b}`))
    for (let step = 1; step <= 8; step++) {
      const title = (await page.locator('h1').first().textContent()) ?? ''
      if (/Health/.test(title)) {
        const nones = page.getByRole('button', { name: /^None/ })
        for (let k = 0; k < (await nones.count()); k++) await nones.nth(k).click()
      } else {
        const groups = page.locator('.choice')
        for (let g = 0; g < (await groups.count()); g++) {
          const pick = groups.nth(g).locator('button[aria-pressed]')
          if (await pick.count()) await pick.first().click()
        }
        const lose = page.getByRole('button', { name: /^Lose/ })
        if (await lose.count()) await lose.first().click()
      }
      for (const [label, value] of [['Date of birth', '1994-12-24'], ['Height (cm)', '170'], ['Weight today (kg)', '70']]) {
        const field = page.getByLabel(label, { exact: true })
        if (await field.count()) await field.fill(value)
      }
      await note(title)
      const next = page.getByRole('button', { name: /^(Next|Skip this step)$/ })
      if (!(await next.count())) break
      await next.click()
      await expect(page.locator('h1').first()).not.toHaveText(/Making/, { timeout: 15_000 })
    }
    await expect(page.getByRole('button', { name: 'Yes, suggest a plan' })).toBeVisible()
    await note('Your plan')
    await page.getByRole('button', { name: 'Start my plan' }).click()
    for (const tab of ['Today', 'Workouts', 'Progress', 'Me']) {
      await page.getByRole('tab', { name: tab }).click()
      await page.waitForTimeout(500)
      await note(tab)
    }
    expect(bad).toEqual([])
  })
}
