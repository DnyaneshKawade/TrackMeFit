# Work log

Newest first. One entry per finished piece of work: what changed, which tests cover it, and anything left open.


## 2026-12-26: T-299 one-line meals pick the plain dish

"2 roti, dal, aloo sabzi" now gives roti, moong dal and sukhi aloo sabzi: 524 calories, not 1,205. Plain words skip combo plates, raw and dry foods, and names with extra words. Common words like rice, egg, milk and chai map to their everyday dish. Checked on 35 everyday meals. Tests: mealLine.test.ts T-299 1-5.

## 2026-12-26: T-298 no more blank buttons in setup

DK found a blank button on the plan step. The setup pill style hit every button in a choice row, including main buttons. Now it only styles pick buttons. A new browser test walks all setup steps and the 4 tabs, in day and night, and fails on any button with unreadable words.

## 2026-12-26: Ask index builds faster (T-244)
- Words are read in one pass, and accents are folded only when the text has them.
- Each word needs one map look-up while the index is built.
- A 20,000-card index now builds about 16% faster.
- The speed test takes the fastest of three builds, so a busy test machine doesn't fail it. The 1,000 ms limit stays.
- Tests: `src/engine/ask.test.ts` (11).
## 2026-12-26: T-297 picked setup buttons readable again

DK found that picking Female in setup made the button blank. Setup styles set a white background on every choice, so the picked one had white text on white. Now only unpicked choices get that background. A browser test checks the contrast.

## 2026-12-26: T-296 coach guide

Coaches can search 40 research cards in 7 topics from the Clients page. Each card says what to do, what studies found and how sure they are. Tests: guide.test.tsx 1-3.

## 2026-12-26: T-295 starting plan and meal plan refit

New clients get a one-tap starting plan from their sign-up answers. Risky health answers need a doctor's OK first. Meal plans now follow new targets with the same foods. Tests: startKit.test.ts 1-5, startKit.test.tsx 6-9.

## 2026-12-26: Drop-off radar (T-294)
- New `client_activity` database function: 4 weeks of food and workout days per client, in one call.
- The radar compares each client with their own usual weeks, and watches slow starts.
- Clients shows "Might stop soon" with reasons and a kind message to send in one tap.
- Tests: src/db/clientActivity.test.ts 1-2, src/engine/dropRisk.test.ts 1-5, src/coach/dropRadar.test.tsx 6-7.

## 2026-12-26: Drafted check-in replies (T-293)
- The app drafts each weekly check-in reply for the coach: a win, one change with its reason, a habit.
- It suggests one calorie or protein step when the numbers call for it; the coach saves it with the reply.
- Clients shows a "Check-ins to answer" queue, going from one client to the next.
- Tests: src/engine/checkInDraft.test.ts 1-6, src/coach/checkInQueue.test.tsx 7-8.

## 2026-12-25: The app opens fast (T-299)
- The app opens from the phone's saved sign-in. Before, it waited for two network trips first.
- The app's page and main files are saved when a version installs. The app opens from that copy at once.
- A fresh copy of the page is saved in the background, for the next open.
- Every row rule now reads the signed-in person once per query, as Supabase advises.
- The page links to the database early, and asks for its two fonts at once.
- Tests: `src/auth/fastStart.test.ts` (5), `src/swSpeed.test.ts` (4), `build/swStamp.test.ts` (5), `src/db/rlsSpeed.test.ts` (2).

## 2026-12-25: Play Store listing (T-266)
- Listing text in English and Hindi in build/storeListing.ts, checked against Play limits and name rules.
- Six phone pictures in the Bento look, made by scripts/store/screenshots.mjs.
- The banner drops "Free", since Play does not allow price words in pictures.
- docs/play-store.md: coach UPI records in data safety, and why Play billing is not needed.
- Tests: build/storeListing.test.ts 1-6.

## 2026-12-25: Shareable result card (T-292)

- The coach asks to share a client's result as exact words; the client says yes or no; no name or photo.
- Tests: src/db/resultShares.test.ts 1-3, src/engine/resultCard.test.ts 4-5, src/coach/resultShare.test.tsx 6-7.

## 2026-12-25: Coach pages on a laptop (T-291)

- Clients and a client's page use two columns from 960 px; phones unchanged. CSS only.
- Test: e2e/app.e2e.ts "Coach pages use two columns on a laptop (T-291)".

## 2026-12-25: Coach group board (T-290)

- Clients can join their coach's group board; it ranks habit days in the last 7 days, first names only, never weight.
- Only members and the coach see it.
- Tests: src/db/coachGroups.test.ts 1-3, src/coach/groupBoard.test.tsx 4-5.

## 2026-12-25: Paste a plan as text (T-288)

- The plan editor reads a pasted plan into days, with a preview and names it can't find.
- Plain "bench press" falls back to the barbell, then dumbbell, then machine one.
- Tests: src/training/textPlan.test.ts 1-3, src/training/pastePlan.test.tsx 4.

## 2026-12-25: Coach payments by UPI (T-142)

- Direct UPI picked (coordinator, 25 Dec): ₹0 cost, money goes straight to the coach, no keys or KYC.
- Coach sets UPI ID and fee; client pays and taps "I paid"; coach taps "Got it" or records cash.
- Tests: src/db/coachPayments.test.ts 1-3, src/engine/coachPay.test.ts 4-5, src/coach/payments.test.tsx 6-8.

## 2026-12-25: Coach habits (T-289)

- Coaches set up to 3 small daily habits per client; clients tick them; the coach sees days done and streaks.
- Clients tick on the Your coach card (Progress tab), next to the coach chat.
- Tests: src/db/coachHabits.test.ts 1-3, src/engine/habits.test.ts 4-5, src/coach/habits.test.tsx 6-7.

## 2026-12-25: Ask comparison cards (T-285)
- 2,624 cards compare two exercises for the same muscle, like bench press vs dumbbell press.
- 1,227 cards compare two foods of the same kind, like roti vs rice, chai vs coffee or idli vs dosa.
- Dish titles changed from "X: calories and protein" to "Calories in X". The old title made "protein" weak in search.
- Ask now has 10,242 cards, and answers in about 100 to 160 ms on a slow phone.
- The first files Ask loads grew from 600 KB to 800 KB of word lists, so common words never wait.
- Tests: probe of every card, `src/ask/askPack.test.tsx` (15), `src/engine/ask.test.ts` (1).

## 2026-12-25: Coach message timer switches on by itself (T-287)

- A migration switches on pg_cron and schedules the 10 am coach messages, so DK has nothing to do by hand.
- Tests: src/db tests (166) run the migration where pg_cron is missing and nothing breaks.

## 2026-12-25: Automatic coach messages (T-287)

- DK: "it should be cake walk for coaches to coach people".
- Coaches switch on four kind rules with their own words; the server sends them at 10 am, one a day at most.
- The timer needs pg_cron switched on; the migration only schedules it then.
- Tests: src/db/coachNudges.test.ts 1-5, src/engine/coachNudges.test.ts 6-7, src/coach/autoMessages.test.tsx 8.

## 2026-12-25: Coach Today and the week review (T-286)

- DK asked to make our coach tools the best choice for coaches. The study is in trackmefit-notes/coach-platform-study-dec-2026.md.
- Coach Today lists who needs a message now, with a kind ready message and one-tap Send.
- A client's page opens with their week as five number tiles. Chat has quick replies.
- New to-do tasks T-287 to T-292 from the study's other gaps. Payments stay T-142.
- Tests: src/engine/coachReplies.test.ts 1-4, src/coach/coachToday.test.tsx 5-7, browser test Coach Today.
## 2026-12-25: Nightly backups for going live (T-228)

DK asked to go live. Supabase Free keeps no backup we can download, so GitHub now makes a locked copy each night at 03:00 India time. It holds roles, schema and data, locked with AES-256, and is kept 30 days. It does nothing until DK adds the `BACKUP_PASSPHRASE` secret. It skips while the repo is public. Photos are not copied yet.
- Tests: `src/ops/backup.test.ts` (1-6).

## 2026-12-25: Welcome page in the Bento look (T-285)

- DK: "welcome page needs to be updated as per new ui".
- The welcome page now uses Bento tiles, the app's fonts, number tiles and a dark end card, in day and night.
- New phone pictures (scripts/store/screenshots.mjs) and a new store picture show the new look.
- The Privacy, Terms, Delete account and What's new pages, the targets form, plan editor, file picker and admin pages got the look too.
- Tests: build/welcomePage.test.ts 1-3, build/privacyPage.test.ts.
## 2026-12-25: Ask dish and food cards (T-249b)
- 2,435 dish cards give one serving's calories, protein, carbs and fat, from the app's own recipes.
- 520 single food cards give the same per 100 g, from the app's food list (USDA).
- 37 activity cards give calories burned in 30 minutes, like kabaddi or jhadu pocha.
- 653 exercise cards say which muscles each one works, and two swaps.
- Dish and food cards now say if they suit weight loss, from their calories, fat and protein.
- Adding weight loss phrasings to every food card made Ask slow (450 to 1,000 ms), so they stay out.
- 71 cards name the best exercises per muscle and kit, like dumbbell chest.
- 1,104 cards say how much half the oil, ghee or sugar saves in a dish.
- The most asked words now preload with all their parts, so split words don't load late.
- The first Ask file is now 1 KB (was 52 KB). The word list loads only when a question has a typo.
- On a slow phone, Ask answers in about 100 to 300 ms with all 6,403 cards, as fast as before.
- Tests: `src/ask/askPack.test.tsx` (2, 10, 13, 14), `src/engine/ask.test.ts`, speed check.

## 2026-12-25: every page like the drawings (T-284 part 2)

DK asked for templates of every page first, then "do it all". Built all 21 pages to their drawings: sign in, setup, Workouts plan days and plan tiles, ready-made plans, start a workout, running workout clock tile, records month, weekly check tile, Me, Settings switches, Coach and family, Ask full screen. Pages inside a tab drop the top bar. Checked side by side in day and night.

## 2026-12-25: Template layout on every tab (T-284)

DK said only Today matched the template. Each tab now has the template's layout, not just its colours. Workouts got a Today tile and number tiles. Progress got a goal ring, chart and tiles. Add food and a running workout fill the screen.

## 2026-12-25: Ask batch 7 and a smaller index (T-248, T-249)
- Batch 7 adds 1,000 cards, plus how-to cards for 89 gym exercises in the app.
- "How many calories in dhokla" now finds dhokla, not samosa.
- Every health answer shows the "not medical advice" note, old cards too.
- Very common words are split across index files. The first file no longer lists card ids.
- 2,485 dish calorie cards were built but held back: they made Ask too slow on a slow phone (T-249b).
- Tests: `src/engine/ask.test.ts` (4, 10-13), `src/ask/askPack.test.tsx` (2, 10, 13), speed check.

## 2026-12-25: Bento look step 6 (T-283)

The setup questions, welcome page, gym, family sign-in and admin pages now match the Bento look. Fields are soft round boxes, headings use Sora, and info boxes are blue tiles.

## 2026-12-25: Saving GitHub Actions minutes (T-282)

DK's free minutes were nearly used up (1,803 of 2,000). One run took about 10 to 12 minutes, with unit tests 7 minutes and browser tests 2. Each PR ran twice: once on the PR and again on main after the merge. Now it runs once. A newer push stops the older run. Drafts, notes-only changes and `[wip]` previews run nothing. Ask-card-only changes skip the browser and speed checks. About 22 minutes per PR becomes about 11.

## 2026-12-24: Bento tiles look, steps 4 and 5 (T-278, T-279)
- Progress, Me, Settings, sign in, setup, coach and social pages now use the tiles, dark main buttons and soft chips.
- Continue with Google shows Google's coloured G, as Google's button rules ask.
- CSS plus the G icon; existing tests pass.

## 2026-12-24: Bento tiles look, step 3 (T-277)
- Workouts and the running workout now use tiles: plan cards, a blue timer tile, soft set boxes and dark chosen chips.
- CSS only; training tests pass.

## 2026-12-24: Bento tiles look, step 2 (T-276)
- Add food and Ask now match the page mock-ups: rounded search, pill chips, list tiles, amber usual-meal tile, blue answer tile.
- CSS only; existing Add food and Ask tests pass.

## 2026-12-24: Bento tiles look, step 1 (T-275)
- DK picked "Bento tiles" in Ocean blue, day and night, from ten mock-ups, and asked for the template's sizes, fonts and layout.
- New colour tokens for day and night, Inter text and Sora headings and numbers, floating dark tab bar, dark main buttons.
- The day ring shows calories left; parts show "eaten of target". Today's checklist became This week and Weight tiles.
- Water tracking removed at DK's request (card, store, app shortcut). The journey bar moved to Progress.
- Tests: src/log/bentoTiles.test.tsx (2), plus updated ring, week, shortcut and journey tests.

## 2026-12-24: UI pass 1 and welcome page on first visit (T-274, T-224b)
- Off Today, the top bar is one slim line, so each tab's content starts higher.
- The journey bar shows only the current step name; Add food shortcuts stay on one line.
- First-run setup no longer shows the Ask button.
- New visitors see the welcome page once; "Start free" opens Create account. Sign-in links to it too.
- Tests: src/App.test.tsx, src/welcome/firstVisit.test.ts (2), src/auth/SignIn.test.tsx (2).
## 2026-12-24: T-244 Ask split index for 10,000+ cards

- The cards no longer ship inside the app. Each build writes small files under `/ask/`, and a question loads only what it needs.
- One ranker reads either the full library or the split files, so both give the same answers.
- New: a typo fixer, sound-alike Hinglish spellings, Hindi script, and the last language for short questions.
- Files stay in an LRU cache while the app is open, and the service worker keeps them offline.
- The weekly tip reads a small tips file of at most 520 cards.
- A starter pack loads after sign-in: the most used index files, then about 130 cards. On the slow-phone check the answer shows in about 300 ms, inside the 400 ms budget.
- The app download is about 120 KB smaller, since the cards left it.
- Tests: `src/ask/askPack.test.tsx` (1-12). Ask box tests now wait for the answer to load.

## 2026-12-24: T-243 Ask library batch 6 (197 cards)

- 197 new cards, each in English and Hinglish. The library now has 499.
- Topics: Indian dishes one by one, exercises move by move, carbs, fats and calories, how the body works, pain and injuries, single foods, veg, vegan, Jain and fasting diets, habits, training methods, women and older adults.
- New cards live in `src/ask/cards/b6/`, written as short rows through `make.ts`.
- New topic: "How the body works".
- Faster search: word counts and length factors are worked out once, and scoring uses flat arrays. A 10,000-card search went from about 21 ms to about 6 ms.
- The Ask box builds its index while the phone is idle, so pressing Ask only searches. On the slow-phone speed check, the answer now shows in about 120 ms, down from about 300 ms.
- Some old phrasings moved to the new, more exact cards.
- Tests: `src/engine/ask.test.ts` (4, 10), `src/ask/hinglish.test.tsx` (1-3), words test.

## 2026-12-24: Welcome page and store picture (T-224b)
- New /welcome.html: what the app does, six features, three phone pictures and a "Start free" button.
- Play Store feature graphic, 1024 × 500, at public/store/feature-graphic.png.
- Nothing is uploaded; going live is not planned yet.
- Tests: build/welcomePage.test.ts (2), src/words.test.ts.

## 2026-12-24: Look, step 2 (T-273)
- Progress: today's weight is a big number that counts up.
- Me: round letter picture and a large name; shorter details card.
- Workouts: shorter empty-plan line.
- Tests: src/training/Workouts.test.tsx (wording), src/account/Account.test.tsx.

## 2026-12-24: T-243 Ask library batch 5 (199 cards)

- 199 new cards, each written in English and Hinglish. The library now has 302.
- Topics: fat loss, Indian foods, gym, health, women, ages, sleep, mind, habits, cardio, yoga, supplements, drinks and myths.
- New cards live in `src/ask/cards/b5/`, with Hinglish inside each card.
- A few old phrasings moved to the new, more exact cards.
- Tests: `src/engine/ask.test.ts` (4, 10), `src/ask/hinglish.test.tsx` (1-3), words test.

## 2026-12-24: Weight jump note and week story (T-271, T-272)
- Progress calmly explains a 1 kg+ jump on the scale; women also read about periods.
- "Your week" and "Your month" are now stories: one win per slide, then the next step.
- Tests: src/engine/weightJump.test.ts (3), src/progress/Progress.test.tsx (1), src/log/weekCard.test.tsx (2).

## 2026-12-24: Sleep and hunger (T-270)
- The weekly check has a "Something we noticed" box when poor-sleep weeks feel hungrier or harder.
- Based on the person's own last 12 weekly checks; says what it is based on.
- Tests: src/engine/sleepLink.test.ts (4), src/coach/weeklyCoach.test.tsx (1).

## 2026-12-24: Balance a big day (T-269)
- After a day well over target, the Food tab offers to spread the extra over the next 2 days.
- At most 15% less a day, never under the floor, and only when the person says yes.
- Not shown when a coach set the targets.
- Tests: src/engine/balance.test.ts (3), src/log/balanceCard.test.tsx (2).

## 2026-12-24: Today look, step 1 (T-268)
- Calorie and macro numbers count up to their new value; the ring and bars fill smoothly; cards rise in gently.
- Each meal has a line icon: sunrise, bowl, cup and moon.
- Nothing moves when motion is off or the phone asks for less motion.
- Tests: src/ui/countUp.test.tsx (2).

## 2026-12-24: T-247 Ask answers in Hinglish or English

- All 103 cards now have a Hinglish version in a warm, local tone.
- A Hinglish question gets a Hinglish answer. An English question gets English.
- There is no switch. People choose by how they ask.
- Labels, greeting and "For you" lines follow the same language.
- Tests: src/ask/hinglish.test.tsx (1-6), src/ask/askBox.test.tsx (13).

## 2026-12-24: T-246 personal Ask answers and a new Ask button

- Answers greet people by first name and add a "For you" box.
- The box uses their weight, targets, goal, diet and health answers, on the phone only.
- Kidney trouble, diabetes, pregnancy and eating disorders change or hide lines.
- The Ask button was plain because its style loaded only with the Ask box. It now lives in the main styles.
- New look: blue gradient pill, sparkle chat icon, and a soft glow until first use.
- Tests: src/engine/askForYou.test.ts (1-3), src/ask/askBox.test.tsx (17, 18).

## 2026-12-24: T-245 admin list of unanswered Ask questions

- New "Questions" tab on Admin, for content admins and owners.
- Shows questions with no card, grouped by match words, most asked first.
- "Clear" removes a group once a card answers it.
- Tests: src/ask/missGroups.test.ts (1), src/admin/questions.test.tsx (2, 3).

## 2026-12-24: Next up on Today (T-267)
- Today shows a "Next up" card with one thing to do now. It changes through the day: weigh in, each meal, then the workout.
- If you eat the same foods for a meal most days, it asks "Your usual lunch?" and logs them with one tap.
- Tests: src/engine/nextUp.test.ts (4), src/log/nextUpCard.test.tsx (2).

## 2026-12-24: T-243 Ask library batch 4

- Added 23 cards. The library now has 103.
- New: HIIT, skipping and cycling, bands, surya namaskar, flexibility, menopause, after a baby.
- Also: cholesterol, fatty liver, back pain, gut problems, multivitamins, BCAA, drinks, toning, protein safety and timing, losing speed, loose skin, naps and habits.
- Every way of asking finds its own card.
- Tests: src/engine/ask.test.ts (2, 10); words test.

## 2026-12-24: USDA bulk foods in search (T-015)
- Search now finds about 5,000 more plain foods from USDA SR Legacy and the new Foundation list (2026-10-29), like kale or walleye.
- Fast food, restaurant meals, baby foods and US brand products are left out. Foods we already list keep our Indian names.
- They rank after our own foods, so Indian dishes still come first. The app's offline list and download size are unchanged.
- About 6.5 MB in the database, against the 500 MB free limit.
- Tests: src/food/usdaBulk.test.ts (2), src/db/usdaBulk.test.ts (2).

## 2026-12-24: Coach part 3 (T-232)
- Progress shows "Your months plan": the goal in phases, like "Lose fat 12 weeks, then Diet break 2 weeks, then Hold your weight 4 weeks". It says the week you are in.
- When a phase ends, it offers the next one with a reason and a "Why?" card. "Start it" moves on; "Not yet" waits a week. Nothing changes by itself.
- Patterns now offer to move the most-skipped weekday's workout to the next free day.
- Tests: phasePlan (3), monthsPlan screen (3), patterns (3, 4).

## 2026-12-24: Gym owner dashboard and weekly tip (T-263, T-265)
- T-263: coaches can make a gym and share its 8-letter code. Members join on the "Coach and family" page. The owner's Clients tab shows how many members were active this week and who may leave, with a reason each. The owner sees only first name and days of use, never health data. Admin switch `feature:gyms`. Migration `20270103000000_gyms.sql`.
- T-265: a "Did you know?" card on today's Food tab, once a week, from the Ask cards, picked for the person's goal. "Read more" opens the full answer.
- Tests: gymDashboard (2), gym screens (3), gyms DB (4), weeklyTip engine (3) and screen (2).

## 2026-12-24: Stop tracking the speed-check build

- The batch 3 PR added dist-e2e/ to git by mistake. It is build output and is in .gitignore.
- Removed it from git. Local files stay.
- Tests: none needed; no app code changed.

## 2026-12-24: A faster feel (T-251, T-252)

- Buttons shrink a little and darken the moment they are pressed; links fade. The old 300 ms tap wait is gone.
- Main buttons and tabs give an 8 ms buzz, unless motion is off.
- Grey placeholder shapes replace "Loading…" on people's screens (admin keeps text). Screen readers still hear "Loading…".
- Tests: src/ui/feel.test.tsx (3).

## 2026-12-24: T-243 Ask library batch 3

- Added 24 cards: Indian dishes, eating out, gym training, sleep and diet myths. The library now has 80 cards.
- Every one of the 80 cards' ways of asking finds its own card.
- "metabolism" in a question now finds the card about a slow body.
- Tests: src/engine/ask.test.ts (2, 10); words test.

## 2026-12-24: Coach part 2 (T-231)

- A week the coach says "Sleep and rest first", the after-workout review adds no sets (cuts and swaps still happen).
- "Only 30 minutes today" on a workout: main exercises first, 2 hard sets each, about 12 sets; the rest wait.
- T-233 dropped: the Ask box from the market research thread covers it.
- Tests: src/training/setsAfterWorkout.test.ts (7), src/engine/shortWorkout.test.ts, src/training/readiness.test.tsx (6).

## 2026-12-24: T-260 speed check, and playbook gap tasks

- DK asked for speed and feel on par with the best apps.
- CI now times a production build on a slow phone: 4x slower CPU and Slow 4G.
- Budgets: first screen under 2.5 s, tabs and Ask answers under 400 ms, taps under 200 ms.
- Today: first screen 1.3 s, tab 70 ms, Ask answer 110 ms, slowest tap 50 ms.
- Added playbook gaps T-263 to T-266. Press states and placeholder shapes are T-251 and T-252.
- Tests: e2e/app.speed.ts (2).

## 2026-12-24: T-243 Ask library, batch 2

- 30 new cards, 56 in all, across 21 topics.
- New topics: supplements, vitamins, drinks, women's health, health conditions and ages.
- Also exercises, home workouts, yoga, running, mind and more Indian food.
- The matcher now weighs rare words. "How much sodium" no longer gets a ghee answer.
- Coverage counts words matched anywhere in a card.
- "Khoon ki kami" now finds the iron card, not the doctor card.
- Tests: src/engine/ask.test.ts (2 and 5 widened), words test.

## 2026-12-24: T-242 Ask box, part 1

- DK wants people to ask any fitness question, in English or Hinglish.
- He chose answers from our own library, free forever, with no chat AI.
- One question, one answer. Nothing is saved to the person's account.
- The matcher ranks each way of asking with BM25. Hinglish words map to English.
- Chest pain or fainting always gets the see-a-doctor card.
- Off-topic questions get a polite line. Missed questions are kept with no name.
- 26 first cards. The plan for 10,000+ is in docs/ask-library.md.
- Tests: see TASKS.md.

## 2026-12-23: search order SQL fix

- The Database workflow failed on the T-241 search SQL file.
- Postgres refused the search threshold setting, because pg_trgm was not loaded yet.
- The file now loads pg_trgm first. The failed run changed nothing.
- Tests: the database tests and CI.

## 2026-12-23: globals 17 for lint

- Moved the lint word list "globals" from 15 to 17.
- Dependabot's PR #20 came from old, unlinked history, so it could not merge.
- Lint shows the same 3 warnings as before.
- Tests: the full check and CI.

## 2026-12-22: T-241 search order

- "roti" now shows plain roti first, not a packaged roti or a plate.
- Among equal matches, foods with household amounts come first.
- A name match now beats the same word in an alias.
- "egg" shows boiled egg first. Chicken skin no longer answers "chicken".
- The database search matches, through a new SQL file.
- Tests: see TASKS.md.

## 2026-12-22: T-240 mic in the search box

- DK: the Speak button didn't work. He asked for a mic like WhatsApp, for foods and exercises.
- A mic icon now sits inside both search boxes.
- Words show while speaking. Each failure has its own message.
- An iPhone home-screen app blocks voice typing. We wrongly said to allow the mic. Now we point to the keyboard mic.
- Tests: see TASKS.md.


## 2026-12-23: Weekly coach, part 1 (T-230)

DK asked for coaching like the best research-based human coach.
- Everyone gets "Your weekly check" on Progress: six scores, now with "Feeling full" (`check_ins.hunger`). With a coach, it also goes to them, as before; the old card under "Your coach" is gone.
- `src/engine/coach.ts` picks one change a week: slow down, make the plan easier, think about a break, sleep first, fewer days, or keep going. Each has a habit and a "Why?" card from `src/engine/evidence.ts`.
- The Food tab's weekly step holds when the coach keeps calories the same.
- Tests: src/engine/coach.test.ts, src/coach/weeklyCoach.test.tsx, src/profile/profile.test.ts (6b), src/db/weeklyCoach.test.ts.
- Next: T-231 to T-233.

## 2026-12-22: Look part 2 (T-221, T-223, T-225)

- Progress folds today's weight to one line once saved, so results come first.
- Empty screens (friends' feed, challenges, records, food search) get small drawings.
- Earned badges and won challenges can be shared as a square picture.
- Tests: Progress and App tests updated; `src/ui/emptyArt.test.tsx`; `src/share/winCard.test.tsx`.

## 2026-12-22: Add to home screen (T-226)

- From the third day of use, Android Chrome users see a calm card to add the app to the home screen.
- "Not now" hides it for 30 days. Tests: `src/install/install.test.tsx`.
- T-222: water on Today is now one small card with compact buttons.

## 2026-12-22: Play Store ready (T-219, T-224)

- The app manifest now has an id, language, categories and 3 phone screenshots (1080 × 1920), as PWABuilder and Play want.
- `docs/play-store.md` has every step for DK, the listing words, and answers for the Play forms.
- Left open: T-219b (upload, when going live) and T-224b (welcome page and feature graphic).
- Tests: `src/pwa.test.ts` checks the new fields and screenshot sizes.

## 2026-12-22: Badges and missed days (T-217, T-203, T-218)

- Progress has a badge shelf: 12 badges, earned ones first, a tap says how to earn each.
- Badges come from a pure engine and are kept on the phone per person, so none disappear.
- Today's Food tab offers to open plan days from the last 3 days with nothing logged.
- T-218 needed no work: the "Your week" card (T-149) already shows last week's wins and one next step.
- Tests: 7 engine and 4 screen for badges, 5 for missed days.

## 2026-12-22: Challenges (T-216)

- Progress has a Challenges card with 5 ready-made goals, like "Log food 21 days".
- Progress counts what people already log, worked out by a pure engine with reasons.
- Friends see each other's challenge counts, and can join with one tap.
- New feature switch "Challenges". Table `challenge_joins`, RPC `friend_challenges`; the migration runs on merge.
- Tests: 7 engine, 6 database, 6 screen, 1 browser step.

## 2026-12-22: Friends' feed with cheers (T-215)

- Friends now shows a feed of followed friends' workouts, newest first, with a one-tap 👏 cheer.
- "Cheers for you" shows who cheered your workouts.
- New table `workout_cheers` and RPCs `friend_feed`, `cheer_workout`, `my_cheers`; the migration runs on merge.
- Tests: 4 database, 4 screen, 1 browser.

## 2026-12-22: Look part 1 (T-210 plan, T-211 to T-214)

- Asked by DK: bring habits, phone features, social and look to the level of the best apps. Plan and 18 tasks in `specs/T-210-world-class-plan.md`.
- Me was one 5,000-pixel page. Now it is a menu of 6 rows; each opens its own page.
- Phone alerts use switches. The Workouts tab has a Start card and rows with icons.
- Long-press the app icon for Add food, Add water, Start a workout or Log weight.
- Tests: see TASKS.md.

## 2026-12-22: T-053a SQL files run after merge

- Asked by DK: stop running SQL by hand.
- `.github/workflows/migrations.yml` runs `scripts/migrate.sh` after each merge that adds a migration.
- First run marks the 74 files up to 20261228000000 as done. DK confirmed the last three were run.
- Does nothing until DK adds the `SUPABASE_DB_URL` secret (steps in `docs/supabase-setup.md`).
- Tried on a local Postgres 16 with Supabase CLI 3.7.0: marks old files, runs only the new one, stops on a bad file.
- Tests: see TASKS.md.

## 2026-12-21: T-202 meal plan history

- Asked by DK: past days should keep the plan they had.
- Every saved plan was already kept with its time. Now a past day shows the plan in use then.
- Change plan has "See past plans" with dates, and "Use this plan again".
- No database change.
- Tests: see TASKS.md.

## 2026-12-21: T-201 copy targets from the meal plan

- Asked by DK. Edit targets now has "Copy from my meal plan".
- It fills the four boxes from the saved plan. The person still taps "Save targets".
- Tests: see TASKS.md.

## 2026-12-21: T-200 targets follow the meal plan

- Asked by DK, who chose "targets follow plan".
- After saving a changed meal plan, the Food tab offers its totals as daily targets.
- Nothing changes unless the person taps "Use these targets". Training days are kept.
- Tests: see TASKS.md.

## 2026-12-21: T-199 calendar days and exercise sort

- Asked by DK, as in FitNotes. A tapped day now shows a "Go to workout" button for each workout.
- An empty past day offers "Log a workout on this day". It opens Start a workout on that date.
- Your exercises under the calendar sort by last done, done most or name.
- Tests: see TASKS.md.

## 2026-12-21: T-198 short week as the light week

- Asked by DK: a week off, or half a week, is rest like a light week, marked or not.
- The plan card now asks "Count it as your light week?" after 7 days with no workouts, or half the plan or fewer.
- Yes starts week 1 today. No keeps the week and waits 7 days before asking again.
- The app never restarts a block by itself.
- Tests: see TASKS.md.

## 2026-12-21: T-197 light week ends

- Bug from DK: the light week never went away, even after logging regular sets. It could not be skipped.
- Cause: weeks are counted from workouts done, and every week past the hard weeks counted as light.
- Now the light week lasts one week of workouts, then the next block starts at week 1.
- "Skip the light week" on the plan card and in today's workout starts week 1 today.
- Tests: see TASKS.md.

## 2026-11-03: T-196 finished workout fix

- Bug from DK: the clock kept running after Done, and Done came back on reopening.
- Cause: nothing marked a workout as finished. Only the start time was kept.
- Done now keeps a finish time on the phone. The clock stops and Close replaces Done.
- The workout list shows "✓ Done". A new set opens the workout again.
- The finish screen has a trophy with a confetti burst. It stays still with reduce motion.
- Tests: see TASKS.md.

## 2026-11-02: T-194 speak to log

- Add food has a Speak button using the phone's own voice typing. Free, no library.
- Spoken words fill the search. A spoken meal with no commas still splits at each number.
- The first tap shows who may hear the sound. The privacy policy says the same.
- The microphone is now allowed for our own site only.
- T-193 (label reader) parked by DK for later.
- Tests: see TASKS.md.

## 2026-11-02: T-191 and T-192 usual meal and patterns

- Add food offers "Your usual breakfast" (or any meal) after 3 recent days with the same foods. One tap adds them all.
- Progress shows Patterns: weekend vs weekday calories, the meal with least protein, the usual skip day and the most regular workout day.
- Facts only, each with what it rests on. No blame, no advice.
- All on the phone. No AI, no database change.
- Tests: see TASKS.md.

## 2026-11-02: T-190 smart food search, one-line meal, what fits now

- Deep study of free-forever "AI" features: `trackmefit-notes/free-smart-features.md`. DK picked 1 to 3.
- Search reads wishes: veg, vegan, Jain, high protein, low fat, low carbs, "under 200 calories", "20 g protein".
- A meal typed in one line becomes foods to check, then one tap logs them. Hindi numbers work.
- Add food shows "What fits now": up to 3 clean foods for the calories and protein left.
- All rules run on the phone. No AI, no server change, no migration.
- Ideas 4 to 7 added as T-191 to T-194.
- Tests: see TASKS.md.

## 2026-11-02: T-187 to T-189 feature switches, My report, no raw download

- Owners turn any of 8 features off in Admin > Today, with a reason. The app hides it.
- The database refuses friends, coach messages and progress photos while switched off.
- Me now shows My report: food, workout and progress stats for 30 days, 90 days or all time.
- "Save as PDF" uses the phone's print screen, so no new library.
- The raw JSON download and the 3 CSV tables are gone. `export_my_data()` is refused for people.
- People can ask for a summary of their data (DPDP Act s.11). Owners get it with a logged read.
- The privacy policy's rights list now matches. DK must run the new migration before merging.
- Tests: see TASKS.md.

## 2026-11-02: T-186 empty workouts don't count, and more browser tests

- Found and fixed: an empty workout closed with nothing logged was kept and counted as a workout.
- Plan days and workouts with a note are still kept.
- New browser tests: gym weights in lb and back to kg, and bringing in weights from another app.
- There are now 21 browser tests.
- Tests: `src/training/Workouts.test.tsx`, `e2e/app.e2e.ts`.

## 2026-11-02: plan for feature switches and "Download my report"

- DK asked for admin switches for any feature, and a stats report in place of the raw data download.
- Study: switches already exist for 3 features (T-042c5); the raw export is `export_my_data()` plus 3 CSV tables.
- India's DPDP Act gives a right to a summary of your data, not a copy, so the change is allowed.
  A summary request must still work when the report is switched off.
- Added T-187 (switches), T-188 (report) and T-189 (remove the raw download).
- No code changed; no tests.

## 2026-11-02: T-185 coach plan checks name the client, and a messages browser test

- The plan's protein check and plan check now name the client when a coach makes the plan.
- Item reasons still say "your", since the client reads them in the saved plan.
- Found and fixed: the plan editor used `name` without the prop, so it read the empty `window.name`.
- A lint rule now forbids the `name`, `status` and `event` browser globals.
- A new browser test: a client and coach message each other, with "1 new message" and "Seen".
- There are now 19 browser tests.
- Tests: `src/engine/mealPlan.test.ts`, `e2e/app.e2e.ts`.

## 2026-11-02: T-184 browser tests for coach meal plans and friends

- Browser tests now share a friend store, so two accounts can follow each other.
- A new test: the coach suggests a meal plan, and the client ticks off breakfast from it.
- Found and fixed: the coach's plan screens said "Build my own plan" and "Your weight today". They now name the client.
- A second test: a friend asks by code, is allowed, and sees the bench press. Your own code is refused.
- Left open: the plan's protein note still says "you" when a coach reads it.
- There are now 18 browser tests.
- Tests: `e2e/app.e2e.ts`, `src/coach/ClientMealPlan.test.tsx`.

## 2026-11-02: T-183 browser test for a coach and a client

- Browser tests now share one world in memory, so a coach and a client can meet.
- A new test: the coach makes a code, the client logs poha and joins, the coach sees it and sets targets, and the client sees them.
- Found and fixed: the coach's food stats said "your calorie target", as if about the coach. They now name the client.
- Found and fixed: the back button on a client's page showed two arrows.
- A second test: the coach answers a weekly check-in and makes a workout plan; the client sees both. It found nothing wrong.
- There are now 16 browser tests.
- Tests: `e2e/app.e2e.ts`, `src/engine/dietStats.test.ts`, `src/coach/ClientView.test.tsx`.

## 2026-11-02: T-182 diet engine checked against the research

- The 36 diet rules in the research notes were checked against the code, as training was in T-179.
- Most match, or were parked by DK. Two gaps were fixed.
- In the first 4 weeks of eating less, each kg lost now counts as about 5,000 calories. Most of it is water, so the learned burn was too high.
- From 65, protein is at least 1.2 g per kg of body weight, to keep muscle.
- Kept as they are, with reasons in the spec: the learning blend, higher protein for lifters, and the waist rule for pace.
- Tests: `src/engine/steps.test.ts` (1), `src/engine/nutrients.test.ts` (1).

## 2026-11-02: T-031e syrups, dried prawns and papad

- Rose, nannari, hazelnut and blue curacao syrups use USDA grenadine syrup until labels arrive. All are mostly sugar.
- Dried prawns are USDA shrimp with most water gone (3 times), about 255 calories and 60 g protein.
- Papad was marked "not in USDA", but USDA has it. Papad dishes now use it and stay "Checked".
- 19 more dishes appear. Dishes still waiting: 115 became 96.
- Schezwan sauce stays waiting: USDA chilli sauces have far less oil.
- DK: run `supabase/migrations/20261227000000_syrup_papad_dishes.sql` in the SQL editor.
- Tests: `src/food/indian/database.test.ts` (1), `src/food/exportFoods.test.ts` (1 new, 3 updated).

## 2026-11-02: T-031d greens, gourds and more dishes

- 15 more label ingredients use a close USDA food until labels arrive: methi leaves (spinach), Malabar spinach, gongura (dock), five gourds (towel gourd), gavar, raw mango, raw papaya, amla, makhana (lotus seeds), black rice and malt drink powder.
- 91 more dishes appear, shown as close guesses. Dishes still waiting: 206 became 115.
- Baby corn and raw jackfruit stay waiting: USDA has only the sweet or ripe kind, 2 to 3 times the calories.
- DK: run `supabase/migrations/20261226000000_greens_gourds_dishes.sql` in the SQL editor.
- Tests: `src/food/indian/database.test.ts` (1), `src/food/exportFoods.test.ts` (1 new, 2 updated).

## 2026-11-02: T-054g browser test for copying and swaps
- A new browser test logs poha yesterday, then copies it to today's breakfast in one tap.
- It then swaps paneer for tofu in a suggested meal plan. Tofu keeps the same protein, and the saved plan shows it.
- Another logs yesterday's workout late and fixes a set. Today's bench press then starts from last time.
- They found nothing wrong. There are now 14 browser tests.
- Tests: `e2e/app.e2e.ts`.

## 2026-11-02: T-054f browser test for recipes
- A new browser test makes a recipe of toor dal and ghee, then logs one serving.
- "toor dal" in a recipe showed a dal packet first. Raw foods now come first, since a recipe is weighed raw.
- Boiled toor dal said "Weigh it raw". 388 USDA foods named boiled, roasted or cooked were marked raw.
- They now say "Cooked weight". Someone weighing boiled dal could have logged nearly 3 times the calories.
- SQL `20261225000000_cooked_usda_foods.sql` fixes them in the database.
- Tests: `src/food/search.test.ts`, `e2e/app.e2e.ts`.

## 2026-11-02: T-031c khoya dishes
- Khoya held back most of the hidden dishes. USDA has no khoya, and dry milk powder is too far off.
- Khoya is buffalo milk cooked down. 1 kg of milk makes about 225 g, so it is 4.4 times USDA buffalo milk.
- That gives 427 calories, 16.5 g protein, 22.8 g carbs and 30.3 g fat per 100 g, close to Indian tables.
- 48 more dishes show in search, such as gulab jamun, peda and kalakand. Dishes waiting on labels went from 254 to 206.
- SQL `20261224000000_khoya_dishes.sql` adds the 48 dishes.
- Tests: `src/food/indian/database.test.ts`, `src/food/exportFoods.test.ts`.

## 2026-11-02: T-031b more dishes with stand-in values
- DK asked to combine similar work. Other foods waiting on labels now use a close USDA food too, like paneer.
- Jaggery uses brown sugar, poha uses white rice, ragi uses millet flour, and five millets use millet.
- Horse gram uses moth beans. Roasted gram and sattu use chickpeas. Soya chunks use defatted soy flour.
- Vermicelli uses dry pasta, whey uses whey isolate, and matta rice uses brown rice.
- 352 more dishes show in search. Dishes waiting on labels went from 606 to 254, mostly khoya now.
- The note names the foods: "A close guess. Paneer and jaggery numbers come from similar foods for now."
- All stand-ins live in one list, `src/food/indian/standIns.ts`. A label value replaces its stand-in at once.
- SQL `20261223000000_stand_in_dishes.sql` adds all 523 stand-in dishes, paneer included.
- Tests: `src/food/indian/database.test.ts`, `src/food/trust.test.ts`, `src/food/exportFoods.test.ts`.

## 2026-11-02: T-031a paneer dishes in search
- DK chose to show paneer dishes now, using a similar cheese's values.
- Paneer uses USDA queso fresco until a paneer label arrives. 171 dishes now appear in search, like Paneer tikka.
- They don't get the "Checked" badge. The amount screen says "A close guess. Paneer numbers come from a similar fresh cheese for now."
- "paneer tikka" found Paneer burger first. Paneer tikka now has "paneer tikka" as a name, so it comes first.
- SQL `20261222000000_paneer_dishes.sql` adds the 171 dishes to the database's food table, if it is loaded.
- Tests: `src/food/indian/database.test.ts`, `src/food/trust.test.ts`, `src/food/exportFoods.test.ts`, `src/db/foodSearch.test.ts`, `e2e/app.e2e.ts`.

## 2026-11-01: T-054e browser test for food logging
- A new browser test searches with a typo, makes a new food, changes its amount, quick adds and removes a food.
- Search on the phone found nothing for "chiken curry". It now finds close spellings, like the database search does. "Chicken curry (home style)" comes first.
- The bin removed a food at once. A note now says "Removed Poha." with an Undo button.
- The test also found 192 home paneer dishes missing from search, because paneer has no label values yet (T-031). DK was asked whether to use a similar cheese's values for now.
- Tests: `src/food/search.test.ts`, `src/log/undoRemove.test.tsx`, `e2e/app.e2e.ts`.

## 2026-11-01: T-054d browser test for setup
- A new browser test walks all 7 setup steps and starts the plan.
- Protein now says "1.4 g per kg of 64 kg. This is your weight at BMI 25". It used to call 64 kg "a healthy weight", right under a healthy range of 48 to 58 kg.
- The usual-day note now says "less than you burn", not just "less".
- Another browser test takes the suggested training plan, logs two squat sets and finishes the workout. It found nothing wrong.
- A third adds today's weight, an earlier weight and a waist size on Progress. It found nothing wrong.
- After skipping setup, "Suggest targets and meals" in Your details showed NaN for every number. It now names the missing answers and opens those steps first.
- Tests: `src/engine/nutrients.test.ts`, `src/profile/profile.test.ts`, `src/profile/summary.test.ts`, `e2e/app.e2e.ts`.

## 2026-11-01: CI runs on Ubuntu 24.04
- GitHub moved "ubuntu-latest" to Ubuntu 26.04. Playwright 1.56 can't install Chromium there, so the browser tests failed on main.
- CI now runs on Ubuntu 24.04. Move up when Playwright supports 26.04.

## 2026-10-31: T-054c browser tests for targets, the meal plan and coaches
- A new browser test sets targets, takes a suggested plan and ticks breakfast.
- The protein check said the picks were enough, while the note said hung curd was added. Now the check names the added food.
- "Get your plan" now ticks once someone who skipped setup has targets or a plan.
- The Snacks tick box is now called "Ate all of Snacks", not "Snack".
- Coaches get no setup questions, so their setup steps stay ticked. T-054b had left them open.
- New browser test: a coach signs up, makes an invite code and cancels it.
- Tests: `src/engine/mealPlan.test.ts`, `src/engine/firstSteps.test.ts`, `src/log/TodayPlan.test.tsx`, `e2e/app.e2e.ts`.

## 2026-10-31: T-054b new-account fixes
- Browser tests on a brand-new account found three wrong messages. All are fixed.
- Day one no longer says "Welcome back".
- The week count gives no rest days before someone's first day.
- Skipping setup now starts First steps at 0 of 5, with "Weigh in once".
- New browser test: add water, weigh in, and see First steps go up.
- Tests: `src/engine/welcomeBack.test.ts` (1), `src/log/kindWeek.test.ts` (1), `src/engine/firstSteps.test.ts` (1), `e2e/app.e2e.ts` (1 new, 1 extended).

## 2026-10-31: T-144 water tracking
- The Food tab has a Water card: one tap adds a glass, with a goal of 8.
- People can change the goal from 4 to 16 glasses.
- With a kidney or heart condition, there is no goal, only a doctor note.
- Needs SQL `20261221000000_water.sql`.
- Tests: `src/engine/water.test.ts` (3), `src/db/water.test.ts` (1), `src/log/water.test.tsx` (5).

## 2026-10-31: T-054 browser tests
- Playwright now runs the real app in Chromium at phone size, in CI.
- It checks sign-in, logging a roti and logging a bench press set.
- It also fails on any script error or sideways scroll.
- Tests: `e2e/app.e2e.ts` (3).

## 2026-10-30: T-034 greens and juices review
- Checked every dish that needed oil or sugar to pass the old energy check.
- Less oil in pat shak, lingri sabzi, Kashmiri haak and monji haak. Sugared drinks were already right.
- New test keeps home greens at 6% fat or less.
- Tests: `src/food/indian/database.test.ts` (1).

## 2026-10-30: T-042c2 growth counts, T-042c5 switches and a banner
- Feedback page: Growth shows how far new people got, and how many use meal plans, photos, coaches and friends. Counts only.
- Today page: owners turn new sign-ups and food sharing off, and set a banner everyone sees. Each needs a reason.
- Needs SQL `20261219000000_admin_growth.sql` and `20261220000000_switches.sql`.
- Tests: `src/db/adminGrowth.test.ts` (1), `src/admin/growth.test.tsx` (1), `src/db/switches.test.ts` (3), `src/admin/switches.test.tsx` (3).

## 2026-10-30: T-172 room in the main download
- Supabase file storage and live updates now load only when first used, through small stand-ins.
- Main download: 138.0 KB → 115.3 KB of the 140 KB limit.
- Checked by starting the built app in a browser: no errors.
- Tests: `src/sb/lean.test.ts` (2).

## 2026-10-30: T-145 friends
- Workouts has a Friends screen: your friend code, "Ask to follow", and asks to allow or refuse.
- Followers see a friend's workouts and sets, never food, weight, photos or notes. Either one can end it.
- Needs SQL `20261218000000_friends.sql`.
- Tests: `src/db/friends.test.ts` (2), `src/friends/friends.test.tsx` (3).

## 2026-10-30: T-042c1 and T-042c4 owners' Today page and safety alerts
- Owners open the Admin tab on Today: sign-ups, active people, waiting work, and space against the free plan.
- Safety alerts list very low coach targets, 3 weeks of fast loss, and new sign-ups under 18. Owners can email the person or pause the coach.
- The daily email is now T-042c1b. Needs SQL `20261217000000_admin_today.sql`.
- Tests: `src/db/adminToday.test.ts` (2), `src/admin/today.test.tsx` (2).

## 2026-10-30: T-042b admin Foods page
- People can share an own food from My foods, and report a mistake on any food from our list.
- Content admins and owners get a Foods page: shared foods to check, wrong-food reports, fixing our foods, missed searches and popular own exercises.
- Approved foods join the list as "Member food", with the reviewer kept. Every change goes in the admin log.
- Needs SQL `20261216000000_food_admin.sql`.
- Tests: `src/db/foodAdmin.test.ts` (5), `src/admin/foods.test.tsx` (2), `src/log/foodHelp.test.tsx` (3).

## 2026-10-30: T-179 to T-181 workout engine fixes from the research
- Intermediate and advanced lifters now start chest, back, quads and hamstrings at 10 or more sets a week.
- People 60 and over can pick 4 days. 3 stays our pick.
- A superset of two exercises for the same main muscle shows a warning with a better pair.
- Tests: `src/training/starterPlan.test.ts`, `src/training/olderDefaults.test.ts`, `src/engine/superset.test.ts`, `src/training/Workouts.test.tsx`.

## 2026-10-30: T-045b tables out and weights in
- Account now saves three tables as CSV files: food log, workouts, and weight and body size.
- Progress has "Bring in weights from another app". It reads a CSV on the phone and adds only days without a weigh-in.
- Tests: `src/account/tables.test.tsx` (2), `src/progress/importWeights.test.tsx` (3).

## 2026-10-30: T-080 a coach makes a new exercise for a client
- In a client's plan, "+ New exercise" now saves the exercise in the client's own list.
- Templates copy the coach's own exercises to the client, instead of leaving them out.
- Database: one new rule (migration `20261215000000_coach_exercises.sql`).
- T-018e (iPhone scanning) is parked for later, as DK asked.
- Tests: `src/db/coachExercises.test.ts` (2), `src/coach/ClientView.test.tsx` (2).

## 2026-10-30: workout engine checked against the research
- Compared each engine rule with meta-analyses and the ACSM 2026 position stand (`reviews/engine-vs-evidence.md` in the project files).
- 11 of 14 rules match. New tasks: T-179 start sets near 10, T-180 a 4th day for 60 and over, T-181 same-muscle superset warning.
- A plan across many blocks is not added: the type of periodization does not change growth.
- No code change. No tests.

## 2026-10-30: T-018d look up packs on Open Food Facts
- A scan of a pack we don't have now asks Open Food Facts. If it has the pack, it opens ready to log, with the credit.
- The new `food-pack` server function keeps each pack it finds, so the next scan is instant. Misses are asked again after 7 days.
- Open Food Facts data stays in its own table. Only the barcode is sent, never who scanned it.
- Setup: `docs/pack-lookup-setup.md` (one SQL file, one function). The iPhone scanning library is now its own task, T-018e.
- Tests: `src/food/packLookup.test.ts` (6), `src/log/packLookup.test.tsx` (2), `src/db/packLookup.test.ts` (1).

## 2026-10-29: T-178 measure our own set rules
- Each set change after a workout now names its rule, like "Healed well: one more set".
- The app saves the rule, whether it was applied, and if the person was stronger.
- The muscle's next workout shows how the rule did. Owners see counts per rule on the Feedback page.
- Database: new table `set_rule_events` and owner function `admin_rules` (migration `20261213000000_rule_events.sql`). DK runs it before merging.
- The privacy policy has one new line about these counts.
- Tests: `src/engine/setRules.test.ts` (2), `src/training/nextTime.test.tsx` (1), `src/db/ruleEvents.test.ts` (2), `src/admin/ruleCounts.test.tsx` (2).

## 2026-10-29: T-177 sets change after every workout
- Right after a plan workout, a "Changes for next time" screen shows set changes for the muscles just trained.
- One workout adds one set at most. Nothing changes until "Apply these changes" is tapped.
- If nothing would change, no screen shows.
- The weekly review now keeps sets as they are, so changes aren't counted twice. It still handles Keep, swaps and the light week.
- Tests: `src/training/setsAfterWorkout.test.ts` (7), `src/training/nextTime.test.tsx` (3), `src/training/Review.test.tsx` (1 changed).

## 2026-10-29: T-176 when was this muscle last trained?
- In a workout's exercise list, picking a muscle now says how many days ago it was trained.
- It is only a hint, like Fitbod's recovery view. It never changes the plan.
- Tests: `src/engine/lastTrained.test.ts` (2), `src/training/lastTrained.test.tsx` (1).

## 2026-10-29: T-175 how hard, right after a muscle's last set
- Once all a muscle's planned sets are done, its last exercise asks how hard it was, and an optional pump.
- The end sheet starts with those answers filled in. Skipping the sheet still saves them.
- Tests: `src/training/quickFeedback.test.tsx` (2).

## 2026-10-26: T-082m how do you feel today?
- Before the first set, an optional question asks how you feel: Good, OK or Tired.
- Tired takes one set off each exercise today, never below one. Weights stay the same.
- It is not asked in the light week, and it never changes next week's plan.
- Tests: `src/engine/readiness.test.ts` (2), `src/training/readiness.test.tsx` (3).

## 2026-10-26: T-174 show what a soreness answer does
- After a "How did it heal?" answer, a ✓ note now shows in its place.
- It says what was saved and what it means for next week's sets.
- "Still sore" adds a tip to stop one set early if sets feel weak. Today's sets stay as planned.
- The main download was 8 bytes over its limit. The training engine moved out of it, which freed 3 KB.
- Before, the question just went away, so it looked like nothing happened.
- Tests: `src/training/sorenessTiming.test.tsx` (4).

## 2026-10-26: T-173 change a logged set
- Each logged set has a ✎ pen next to ✕.
- It fills the usual boxes, tags included, with a note that the set is being changed. Save change puts it back in place.
- The new set is saved before the old one goes, so a failed change loses nothing.
- Tests: `src/training/changeSet.test.tsx` (4).

## 2026-10-26: T-171b workout cards start folded
- Workout cards now start folded to one line.
- The first exercise with sets still to do starts open.
- An exercise you add starts open too.
- Tap anywhere on the name line to fold or open a card.
- The plan and sets done sit on a line under the name.
- Tests: `src/training/dragOrder.test.tsx` (7), with `repOut` and `Workouts` tests opening folded cards.

## 2026-10-26: T-171 drag to change the order
- Drag ⠿ to move an exercise in a plan day or a workout.
- Drag ⠿ to move a food within a meal in the meal plan.
- Arrow keys move one place too.
- A moved exercise leaves its superset.
- A workout's order stays on this phone. The plan keeps its own order.
- Plan days take turns between white and light blue.
- Tap an exercise name in a workout to fold or open its card.
- The plan editor has History for each exercise.
- Tests: `src/engine/reorder.test.ts` (2), `src/training/dragOrder.test.tsx` (6), `src/log/dragFoods.test.tsx` (2).

## 2026-10-25: T-047 diet extras
- New opt-in in the targets form: "Eat more on training days".
- Pick your days. They get 10% more, from carbs. Rest days get less.
- The week adds up the same, and rest days stay above the safe level.
- Stuck at the lowest safe calories? You can now eat a bit more, or stop the diet.
- A test checks that a cut never raises calories on its own.
- Database: new column `diet_targets.training_days`.
- Tests: `src/engine/daySplit.test.ts` (3), `src/engine/stallOptions.test.ts` (2), `src/targets/dietExtras.test.tsx` (3), `src/db/trainingDays.test.ts` (1).

## 2026-10-25: T-046a training after being sick, and fresh exercises
- The block screen has "I was sick". It asks two short questions.
- Still sick with fever or aches: rest. A head cold: an easy workout.
- Well again: carry on, take a light week, or start a new block.
- The light week button is right there.
- Exercises with no gains this block are now ticked to swap, with a reason.
- At most a third of the exercises change at once.
- Left for later (T-046b): learned MEV and MRV, and "felt the muscle".
- Tests: `src/engine/sickDays.test.ts` (3), `src/engine/freshExercises.test.ts` (2), `src/training/sickAndFresh.test.tsx` (2).

## 2026-10-25: T-046b each person's own set numbers, and "didn't feel it"
- The week review now learns each muscle's own top and lowest sets.
- It reads six months of workouts, once. It needs 8 weeks first.
- Numbers move at most 30%, and the review says why.
- After a workout you can tick "Didn't feel it" for an exercise.
- The review then suggests a similar exercise to try.
- Database: new column `muscle_feedback.not_felt_exercises`.
- Tests: `src/engine/learnedLandmarks.test.ts` (5), `src/training/notFelt.test.tsx` (3), `src/db/notFelt.test.ts` (1).

## 2026-10-25: T-170 tap a point on a workout graph
- Tap a dot on a workout graph to see its number and date.
- A button under it opens that day's workout.
- Weekly sets open the last workout of that week.
- Dots are easier to hit with a finger now.
- Tests: `src/training/graphPoints.test.tsx` (3).

## 2026-10-25: T-045 bring in workouts from other apps
- Workouts has a new button: "Bring in workouts from another app".
- It reads CSV files from Strong, Hevy and FitNotes.
- Names we know match our exercises. The rest become your own exercises.
- You can change the guessed muscle before saving.
- Days that already have a workout are left out, so nothing doubles.
- Sets that look wrong, like 900 kg, are left out and counted.
- Everything saves in a few big writes. No database change.
- Left for later (T-045b): our own CSV export and body data import.
- Tests: `src/training/importWorkouts.test.ts` (6), `src/training/importScreen.test.tsx` (2), `src/db/importWorkouts.test.ts` (1).

## 2026-10-25: T-018c scan a pack's barcode
- Add food has a "Scan" button. It opens the camera on phones with a barcode reader.
- Anyone can also type the number under the bars.
- A known pack opens its amount screen. A typing mistake is caught.
- A pack we don't have can be added as a new food. Its barcode is saved for next time.
- New indexes make the lookup fast (`20261210000000_barcodes.sql`).
- Batch-cooked food already works through "New recipe".
- Tests: `src/food/barcode.test.ts` (3), `src/log/scanFood.test.tsx` (4).

## 2026-10-25: T-056 version and what's new
- The Me page shows the app's version and a "What's new" link.
- The version is the newest day in this log, plus how many changes it has.
- The new /changes.html page lists each change by day, newest first.
- Both are made from this log when the app is built.
- Tests: `build/changelog.test.ts` (4), `src/account/Account.test.tsx`, `src/pwa.test.ts`.

## 2026-10-25: T-055 screen reader checks
- Lint now checks screen reader and keyboard rules on every screen.
- Tests run axe on six main screens. It found no problems.
- Lint found two small things, now fixed: tab rows and the QR code text.
- Tests: `src/a11y.test.tsx` (5), plus the lint rules.

## 2026-10-25: T-052 content security policy
- Every page now sends a content security policy header.
- The browser runs only our own code, and talks only to our site and Supabase.
- Other sites can't show the app in a frame.
- Built pages were loaded in Chromium with the header: no blocked items.
- Sign-in on the preview link still needs a manual check.
- Tests: `src/csp.test.ts` (4).

## 2026-10-25: T-168 terms of use
- New page at /terms.html, in plain words like the privacy policy.
- It says people own what they add, and we only keep and show it in the app.
- It bans copying others' work and says how to report a copy.
- It also covers age, "not a doctor", coaches and the law of India.
- Linked from sign-up, the Me page and the privacy policy.
- A lawyer should read it before the store apps go out (T-137).
- Tests: `build/termsPage.test.ts` (3), `src/auth/SignIn.test.tsx` (+1), `src/account/Account.test.tsx`, `src/pwa.test.ts`.

## 2026-10-25: T-169 copy a day in a workout plan
- Each day in the plan editor has a "Copy day" button.
- It copies the exercises, sets and reps to another day or to a new day.
- Copies go after the other day's own exercises, so nothing is lost.
- Tests: `src/training/copyDay.test.tsx` (4).

## 2026-10-25: T-167 credits
- The Me page has a new "Credits" section. It thanks the free food data, font and code the app uses.
- Open Food Facts is named with a link to its licence, as the Open Database License asks.
- Tests: `src/account/credits.test.tsx` (1).

## 2026-10-25: T-049 checked badge and one entry per food
- Search shows "✓ Checked" for USDA, Indian food tables and our own dishes.
- The amount screen says where the numbers come from. A pack label that doesn't add up says so.
- The same food shows once in search: same name, brand and numbers. About 100 repeats in the bundled list.
- The best source is kept: own food, our dish, lab tables, then pack labels. Nothing is changed in the data.
- Tests: `src/food/trust.test.ts` (4), `src/log/foodBadge.test.tsx` (2).

## 2026-10-25: copyright check
- No copyright problems found. Food, exercise, icon, font and library sources are all free to use.
- Added `data/export/README.md` with the ODbL notice for `off_products.csv`.
- New tasks: T-167 credits screen, T-168 terms of use.
- No code change. No tests.

## 2026-10-25: T-166 error screen instead of a blank page
- DK saw a blank page after #186. The new icons work in a real browser, so the cause wasn't found here.
- A crash now shows "Something went wrong.", the error text and a Reload button.
- When a new version removed a file the open page needs, the page reloads by itself once.
- Tests: `src/errorScreen.test.tsx` (2).

## 2026-10-25: T-165 pen, copy and bin icons on every food
- Every food row has a pen (amount), a copy icon (another meal, same day) and a bin.
- On a plan day, "Why this?" and "Change amount" are gone (DK).
- The pen on a planned food logs it at the new amount. The bin hides a planned food for today only.
- Foods added by hand on a plan day show ticked like plan foods, with the name in italics.
- Tests: `src/log/planRowIcons.test.tsx` (4); `TodayPlan.test.tsx` test 6 and `madeForYou.test.tsx` test 1 changed.

## 2026-10-25: T-160b copy and delete icons, copy from the last day
- DK didn't like how copying worked, so the T-048 buttons ("Add this day to today", "Add to today") are rolled back.
- Each logged food now has a copy icon and a bin icon. Copy picks any other meal on the same day.
- "Edit" now only changes the amount, so a quick add has no "Edit".
- Each empty meal offers "Copy from" the last day with food, up to 30 days back. It shows a count, not every food name.
- With a meal plan, "Copy from" doesn't show. The plan's tick boxes do the same.
- Tests: `src/log/sameAsYesterday.test.tsx` (4, rewritten), `src/log/entryActions.test.tsx` (tests 2 and 3 changed).

## 2026-10-25: T-048 copy a meal or a whole day
- On an earlier day of the Food tab, "Add this day to today" copies every food to today, in the same meals.
- Each meal with food on an earlier day has "Add to today".
- Foods are saved one at a time. If the connection drops, the message says how many were added.
- Weekly averages were already on the Progress tab (T-062), so they are not repeated here.
- T-144 water tracking is marked parked (DK, 25 Oct 2026). PR #183 was closed, branch `t-144-water` kept.
- Tests: `src/log/copyDay.test.tsx` (4).

## 2026-10-25: T-140a feedback and who comes back
- Me has a "Send feedback" form: something is wrong, an idea, or something else.
- Owners read it on a new Feedback page in Admin, newest first.
- The same page counts who came back in week 2 and week 4, by join week.
- Needs migration `20261204000000_feedback.sql`. T-140b is the real-user test itself.

## 2026-10-25: T-159 plans feel made for you
- Plans now carry the person's name: "Riya’s meal plan" and "Riya’s plans".
- Small chips show their goal, food choice, days and place.
- Each planned food has "Why this?" with the engine's reason.
- A journey bar under the greeting shows Start, Learning your body, Steady progress and Goal.
- Small wins and the journey bar share one read of weight and food.

## 2026-10-25: T-158 since you started
- Progress now opens with a "Since you started" card: weight, waist, workouts and how long.
- It waits a week, and stays kind when weight goes the other way.
- Photo compare can now show one photo over the other, with a slider.

## 2026-10-25: T-163c clearer phone alert setup
- DK asked for simpler setup steps, mainly for the keys and Vercel settings.
- Rewrote the steps click by click, with what each key is for and a fixes list.
- The key page now has Copy buttons and builds the timer SQL from the project ID.
- Fixed the key page address to track-me-fit-dpvu.vercel.app.

## 2026-10-25: T-163b phone alerts server job
- Added the `send-alerts` Edge Function, run every hour by a database timer.
- One database read gives what the rules need for everyone. No query per person.
- The function runs a copy of the app's alert rules; a test keeps them the same.
- Dead phones are removed. Added a key maker page and click-by-click setup steps.

## 2026-10-25: T-163a phone alerts, part a
- DK chose opt-in alerts with three kinds: food reminder, weekly check, coach messages.
- Added the alert rules, three tables, the switches in Me and a one-time ask in the bell.
- The service worker shows pushes and opens the app on tap.
- Privacy policy now lists alerts. T-100 is replaced by T-163.
- Part b, the hourly server job, is next.

## 2026-10-25: T-164 message panel
- DK asked for the bell to open a side panel, like Instagram or Facebook.
- The list now slides in from the right over the page, with a dark shade behind it.
- A tap outside, Escape or Close shuts it.

## 2026-10-25: T-162 message bell
- DK asked to move the blue Today boxes into one place and chose "Bell + one card".
- A bell next to the day holds all messages with a count. Today shows only the most important one.
- The week dots now sit inside the "Today: X of 4 done" box.
- Added T-163 for phone alerts. DK chose opt-in, with only three kinds.

## 2026-10-25: T-152 friendly voice
- Added the voice rules to `docs/words.md` and spec `specs/T-152-friendly-voice.md`.
- Rewrote 46 messages from the wording check: records and goals lead with the win, stalls and weaker days say "normal" then the next step, empty screens give a first step.
- Setup now says "Your plan, made for you" and "Start my plan". Editing keeps "Use these targets".
- `src/words.test.ts` now checks one "!" and one emoji at most, and no guilt or fake hurry.
- T-153 festival mode parked by DK for later.

## 2026-10-25: T-150 we now know your body
- When 3 weeks of weight and food show the real burn, the Food tab shows a one-time win with the number.
- `learnBurn` is now its own function, used by the weekly check and by this win. No database change.
- Spec: `specs/T-150-we-know-your-body.md`. Tests: `src/engine/bodyLearned.test.ts` (3), `src/log/smallWin.test.tsx` (1 new).

## 2026-10-25: T-147 two setup questions
- The Food habits step asks when you will log food and what you will do after a missed day. Both are optional.
- Answers are saved on the profile and shown in Your details. The welcome-back note uses the missed-day plan.
- Database: `20261201000000_plan_questions.sql` adds `profiles.log_time` and `profiles.slip_plan`. Run it before merging.
- Spec: `specs/T-147-plan-questions.md`. Tests: `src/profile/Onboarding.test.tsx` (2 new), `src/db/planQuestions.test.ts` (1), `src/engine/welcomeBack.test.ts` (1 new).

## 2026-10-25: T-146 making your plan, and first steps
- After setup, a short "Making your plan" screen names each step, then the plan opens with a "Good choice" note.
- The Food tab shows "First steps: 2 of 5 done" until a meal, a workout and a second weigh-in are logged. Hide keeps it hidden.
- No database change. The app test now waits for the plan after the short screen.
- Spec: `specs/T-146-making-your-plan.md`. Tests: `src/profile/Onboarding.test.tsx` (3 new), `src/engine/firstSteps.test.ts` (1), `src/log/firstSteps.test.tsx` (1).

## 2026-10-25: T-151 welcome back
- After 2 quiet days, the Food tab shows one kind note. On return, a comeback win.
- People who slipped get a fresh start note on Monday, the 1st or their birthday.
- No list of missed days and no lower targets. Seen notes are kept on the phone. No database change.
- Spec: `specs/T-151-welcome-back.md`. Tests: `src/engine/welcomeBack.test.ts` (4), `src/log/welcomeBack.test.tsx` (1).

## 2026-10-25: T-149 week and month cards
- The Food tab shows "Your week" for last week, wins first, then one next step.
- In the first 7 days of a month, "Your month" also shows weight before and now.
- One card a day, each shown once. Seen cards are kept on the phone. No database change.
- Spec: `specs/T-149-week-cards.md`. Tests: `src/engine/weekCard.test.ts` (5), `src/log/weekCard.test.tsx` (1).

## 2026-10-25: T-141 kind streaks
- The week count on the Food tab now counts workout days too, and plan days skipped on purpose.
- Up to 2 missed days a week are free rest days. Today is never missed.
- 7 dots show Monday to Sunday. Rest days are grey. The line is never sad.
- A Show or Hide switch on the Me page, kept on this phone. No database change.
- Spec: `specs/T-141-kind-streaks.md`. Tests: `src/log/kindWeek.test.ts` (4), `src/log/kindWeek.test.tsx` (2).

## 2026-10-25: T-148 small wins, and T-102 dropped
- The Food tab shows one calm win a day: first meal, first workout, 10 and 25 workouts, a full week, protein on 5 days, every 2 kg.
- Weight wins use the average weight. Seen wins are kept on the device. No database change.
- T-102 (two-step sign-in for users) was dropped by DK. PR #166 was closed unmerged.
- Spec: `specs/T-148-small-wins.md`. Tests: `src/engine/wins.test.ts` (5), `src/log/smallWin.test.tsx` (3).

## 2026-10-24: T-083 stuck at the calorie floor
- When the goal level is the lowest safe calories and weight barely moves for 2 weeks, the Food tab shows checks instead of a lower number.
- After 8 weeks of eating less, it also offers a 2-week break at the calories you burn. After the break, it offers to go back.
- Uses the stored target history. No database change.
- Tests: `src/engine/floorStuck.test.ts` (4), `src/profile/cutHistory.test.ts` (3), `src/targets/floorCard.test.tsx` (2).

## 2026-10-24: T-136 build my own block
- A "Build my own block" button on the Training tab. It asks days, experience and where you train, then Grow or Keep for 11 muscles and one focus muscle.
- The focus muscle gets an extra exercise on its days and "Grow more". Kept muscles keep one exercise a week.
- The reasons say what changed. The choices save with the plan. No database change.
- Tests: `src/training/buildBlock.test.ts` (5), `src/training/buildBlock.test.tsx` (2).

## 2026-10-24: T-135 ready-made workout plans
- A "Ready-made plans" list on the Training tab with DK's 16 plans in basic English. Each has one plain line.
- The best fit comes first, marked "Best for you", with its reasons. It uses days a week, experience, where you train and age.
- Focus plans set their muscles to Grow more. Fit for Life uses gentle reps and a carry move.
- "Use this plan" opens the plan editor. No database change.
- Tests: `src/training/readyPlans.test.ts` (9), `src/training/readyPlans.test.tsx` (3).

## 2026-10-24: T-082l 60-and-over defaults, rep ranges and rest
- `targetRir` takes `older`: from 60, big lifts keep 2 or more reps left. Age comes from the profile birth date.
- The starter plan caps people 60 and over at 3 days, uses 8-12 reps on big lifts and beginner-size first sets, and suggests a balance or carry move.
- New `repRange` for the starter plan: big lifts 6-10, other compounds 8-12, one-joint 10-15, calves, forearms and abs 10-20.
- Rest: squats and deadlifts 3 minutes; 30 s more after a set to failure, and on compounds from 60.
- The plan editor notes reps above 30.
- Spec: `specs/T-082l-older-defaults.md`. Tests: `src/training/olderDefaults.test.ts` (4), `src/training/olderDefaults.test.tsx` (2).

## 2026-10-24: T-082k reps left check
- New pure engine `src/engine/repOut.ts`: when the check is due, and how the all-out set compares with the guess.
- The workout asks for an all-out last set on the first one-joint move per muscle, once a block, from week 2. It marks the set "to failure" with 0 reps left.
- `suggestNext` ignores reps left on "to failure" sets, so the all-out set does not hold the weight next time.
- Spec: `specs/T-082k-reps-left-check.md`. Tests: `src/engine/repOut.test.ts` (2), `src/training/repOut.test.tsx` (3).

## 2026-10-22: T-082j beginner start
- `nextLoad` takes `linear`: a beginner's big lift adds one weight step when every set reaches the range with 2+ reps left.
- `beginnerLinear` keeps it for 8 weeks from the lift's first workout. A double miss ends it, with a reason.
- A beginner's workout reads up to 30 past workouts per lift, in one read, to find the first date.
- Spec: `specs/T-082j-beginner-start.md`. Tests: `src/engine/beginnerStart.test.ts` (4), `src/training/beginnerStart.test.tsx` (2).

## 2026-10-22: T-082h muscle priority
- The plan editor has a "Muscle focus" list: Grow more, Grow or Keep for each muscle. It can change at any time.
- `nextWeekSets` takes the priority. Grow stops at MAV high, Grow more may reach MRV, Keep holds at MV (at least 2 sets).
- The week review brings a kept muscle down even with no answers. Nothing changes until the person accepts.
- `startingSets` takes the priority; the starter plan still uses Grow.
- Migration `20261130000000_muscle_priority.sql`: `workout_plans.muscle_priority`, only "more" or "keep" saved.
- Spec: `specs/T-082h-muscle-priority.md`. Tests: `src/engine/musclePriority.test.ts` (4), `src/training/musclePriority.test.tsx` (3), `src/db/musclePriority.test.ts` (1).

## 2026-10-22: T-157 motion and buzz for wins
- `src/settings/motion.ts` keeps an On or Off choice on the phone and marks the page. The phone's "reduce motion" always wins.
- CSS pops ticks, "Day done ✓" and records in 0.35 s. A new record buzzes for 140 ms.
- The Me tab has a Motion switch.
- Spec: `specs/T-157-win-motion.md`. Tests: `src/settings/motion.test.tsx` (4).

## 2026-10-22: T-082g soreness timing and pump
- "How did it heal?" moved to the muscle's first exercise in the next workout, as in RP. It shows only when the muscle has history.
- The after-workout sheet now asks effort, pain and an optional pump. Soreness is gone from it.
- `nextWeekSets` follows RP's table. Low pump with early healing adds one set. Pump never adds sets alone.
- Old answers still count: fresh, a bit sore and very sore map to the new values.
- Migration `20261129000000_soreness_timing.sql`: recovery and effort may be empty, not both; new `pump` column.
- Spec: `specs/T-082g-soreness-timing.md`. Tests: `src/engine/sorenessTable.test.ts` (5), `src/training/sorenessTiming.test.tsx` (3), `src/db/sorenessTiming.test.ts` (1). Older training tests updated.

## 2026-10-22: Fix "Day done ✓" overflowing the ring (T-156 follow-up)
- DK's screenshot showed "Day done ✓" at the big number size inside the ring, pushing "calories eaten" out of it.
- It is now a small pill under the ring, above the "left of" line. Tests: `src/log/todayChecklist.test.tsx`.

## 2026-10-22: T-156 Today checklist and evening peek
- New pure engine `src/engine/today.ts`: checklist items, "Day done", the kind over-target line, and the peek at tomorrow.
- `src/training/today.ts` finds today's workout state and tomorrow's plan day with two reads. It loads only when the Food tab opens.
- A rest day counts as done once the week's workouts are in.
- Spec: `specs/T-156-today-checklist.md`. Tests: `src/engine/today.test.ts` (6), `src/log/todayChecklist.test.tsx` (4).

## 2026-10-22: T-155 workout finish screen
- New pure engine `src/engine/workoutSummary.ts`: time, working sets, weight lifted, records and one trend line.
- "Done" now opens a finish screen first, then the feedback questions. Records and the trend use one read of the last year.
- The plan's next day shows as "Next workout:". Plans have no weekdays, so no day is named.
- Three older tests now tap "Next" past the finish screen.
- Spec: `specs/T-155-finish-screen.md`. Tests: `src/engine/workoutSummary.test.ts` (5), `src/training/finishScreen.test.tsx` (2).

## 2026-10-22: T-154 goal strip and goal line
- New pure engine `src/engine/goalWeight.ts`: kg to go and share done from the trend weight, and a likely date range from the last 14 days' pace.
- The Today tab shows a goal strip with a bar. A tap opens Progress.
- The Progress chart draws a dashed goal line when the goal is within 5 kg. A "Your goal" note gives the date range and calls it a guess.
- Spec: `specs/T-154-goal-strip.md`. Tests: `src/engine/goalWeight.test.ts` (5), `src/progress/goalStrip.test.tsx` (4).

## 2026-10-22: T-160 "Same as yesterday" on each meal
- Each meal that is empty today shows "Same as yesterday" when the day before had food in it. The button lists the foods and calories.
- One tap adds each food again, one by one, so it works offline. Copies are not plan ticks.
- On an earlier day the button says "Same as the day before".
- Spec: `specs/T-160-same-as-yesterday.md`. Tests: `src/log/sameAsYesterday.test.tsx` (4).

## 2026-10-22: T-082n light week choice

- In a light week, pick "Week-1 weights" or "Same weight, 3 reps left".
- "Same weight" fills last time's weight. Beginners keep week-1 weights.
- No database change. The choice is kept on the phone.
- Tests: `src/training/lightWeekChoice.test.tsx` (4).

## 2026-10-22: T-161 room in the size budget

- The Food tab is now its own file. It starts loading with the app, so it opens as fast.
- The first download went from 139.8 to 134.8 KB gzip, under the 140 KB budget.
- No database change. No change people see.
- Tests: `npm run size`; the App tests still pass.

## 2026-10-22: screen tasks T-154 to T-160

- From `reviews/screen-check.md` in the project files: the study's hooks applied to the screens.
- Goal strip, workout finish screen, today checklist and "Day done", small motion, progress story card, plans made for you, "Same as yesterday".
- No code change. No tests.

## 2026-10-22: new tasks T-146 to T-153 from the study on keeping people

- From the study `reviews/keep-people-coming-back.md` in the project files.
- New: plan-making screen and first steps, "when will you log", small wins, weekly and monthly cards, "we now know your body", welcome back, friendly voice guide, festival mode.
- T-152 now points to `reviews/wording-check.md`: about 45 messages to rewrite, with before and after.
- Changed: T-141 now has the kind-streak rules. T-100 now sends at most 1 message a day.
- No code change. No tests.

## 2026-10-22: new tasks T-135 to T-145

- Added to the to-do list after a review against other apps and RP.
- T-135 ready-made workout plans, with DK's basic-English names. T-136 build my own block.
- T-137 to T-145: store apps, steps sync, AI help (parked), real-user test, streaks, coach payments, Indian languages, water, friends.
- No code change. No tests.

## 2026-10-22: T-134 change or copy a food

- "Edit" on a logged food changes its amount, or copies it to another meal.
- In the meal plan editor, "Copy to" adds a food to another meal.
- No database change.
- Tests: `src/log/entryActions.test.tsx` (4).

## 2026-10-22: T-133 eaten today against the targets

- The day card shows calories, protein, carbs and fat eaten.
- Each line says how much is left, or how much over, the target.
- No database change.
- Tests: `src/log/eatenToday.test.tsx` (3); `src/targets/TargetsFood.test.tsx` (text changed).

## 2026-10-22: T-132 "calories", not "kcal"

- Every screen and reason now says "calories" instead of "kcal".
- The simple-words test flags "kcal" in new text. `docs/words.md` says the same.
- No database change.
- Tests: `src/words.test.ts`; expected text updated in 19 test files.

## 2026-10-22: T-131 two ways to make a meal plan

- "Make a meal plan" now shows two choices: build my own, or suggest a plan.
- Only "Suggest a plan" asks for protein foods. "Back" returns to the choices.
- Calories, protein, carbs and fat targets show on top. While building, the plan's amounts show too.
- No database change.
- Tests: `src/log/planChoice.test.tsx` (6); 3 older tests now tap "Suggest a plan".

## 2026-10-22: T-130 remove an exercise from today

- Each exercise without sets in a workout has ✕. It leaves today's workout only, with Undo.
- The plan is not changed. Removals are kept on the phone.
- No database change.
- Tests: `src/training/removeExercise.test.tsx` (5).

## 2026-10-22: T-129 build your own meal plan

- "Make a meal plan" now offers "Build my own plan". It starts with empty meals.
- "Delete meal plan" in the plan editor asks first. Logged food stays.
- No database change.
- Tests: `src/log/ownMealPlan.test.tsx` (4).

## 2026-10-22: T-128 open a past workout

- Each workout on a calendar day has "Open". It opens the workout to add or remove sets, or delete it.
- Done goes back to Records. Past workouts skip the muscle questions.
- No database change.
- Tests: `src/training/openPastWorkout.test.tsx` (4), `src/training/Records.test.tsx` (1 changed).

## 2026-10-22: T-127 graphs update after a delete

- A deleted workout or set no longer shows in graphs, records, history or the calendar while its delete waits.
- The waiting delete keeps its set ids, so the graphs can hide them.
- No database change.
- Tests: `src/training/offlineStore.test.ts` (1 new).

## 2026-10-21: T-121 share a workout as text

- "Share workout" in a workout, and "Share" on each workout of a calendar day.
- Opens the phone's share sheet, or copies the text. Notes are never shared.
- No database change.
- Tests: `src/engine/shareText.test.ts` (4), `src/training/shareWorkout.test.tsx` (4), `src/training/Records.test.tsx` (1 changed).

## 2026-10-21: T-126 log a past workout

- "Start a workout" has a Workout date box. It starts at today and goes back up to a year.
- A workout started on an earlier date saves there. Its screen shows the date and hides the live clocks.
- No database change.
- Tests: `src/training/pastWorkout.test.tsx` (4).

## 2026-10-21: Myo-reps box style fix

- The myo-reps mini-set box now looks like the other fields: same border, size and blue focus ring.
- The set row can't grow wider than a small phone screen, so Log set always shows.
- CSS only (`src/training/training.css`). Checked by eye at 320 px width.

## 2026-10-21: T-120 calendar dots and exercise filter

- Each trained day shows dots for the muscle groups trained, with a colour key.
- "Show days with" marks only the days with one exercise, and keeps it across months.
- No database change.
- Tests: `src/training/calendar.test.ts` (1 new), `src/training/Records.test.tsx` (1 new, 1 changed).

## 2026-10-21: T-125 coach delete rules

- The database no longer lets a coach delete a client's plans, diet targets or meal plans.
- Coaches still add and change them. The person can still delete their own.
- Migration `20261128000000_coach_no_deletes.sql`.
- Tests: `src/db/coachNoDeletes.test.ts` (1).

## 2026-10-21: T-124 more deletes

- A day's measurements can be deleted from its edit form.
- Removed own exercises are listed under "Removed exercises", with "Bring back".
- Exercise settings have "Clear all settings".
- Open change and coach requests can be withdrawn.
- Removing a weigh-in, photo or certificate, or deleting a plan, now asks first.
- Migration `20261127000000_withdraw_requests.sql`.
- Tests: `src/training/moreDeletes.test.tsx` (2), `src/db/withdrawRequests.test.ts` (1), and new or changed tests in Progress, Photos, Account, Workouts and CoachStatus.

## 2026-10-21: T-123 workout deletes

- A workout can be deleted from its page. It asks first and says how many sets go.
- A skipped day has "Undo skip", so the plan's next day comes back.
- Removing a set or cardio entry shows "Undo" to put it back.
- Deletes made offline wait and are sent later.
- No database change.
- Tests: `src/training/deleteWorkout.test.tsx` (3), `src/training/offlineStore.test.ts` (2 new).
- Left open: T-124 (other deletes) and T-125 (coach delete rules).

## 2026-10-21: T-122 graph choices and volume

- Exercise graphs list every choice, even with nothing logged.
- Volume choices now say "volume". A new "Total sets" choice counts working sets.
- Records have a Training volume graph: workout volume, or weekly sets for one muscle.
- The graph dropdown uses the Calm Ocean look.
- No database change.
- Tests: `src/engine/volumeHistory.test.ts` (3), `src/training/trainingVolume.test.tsx` (3), `src/training/Records.test.tsx` (2 changed).

## 2026-10-21: T-119 exercise goals

- Exercise settings take a goal weight and reps, like 100 kg × 1.
- Records show the best set towards it, like "90% of the way", or that it was reached.
- The weight graphs show the goal as a dashed line.
- Migration `20261126000000_exercise_goals.sql` adds `goal_kg` and `goal_reps` to `exercise_settings`.
- Tests: `src/engine/goal.test.ts` (4), `src/training/exerciseGoals.test.tsx` (3), `src/db/exerciseGoals.test.ts` (1).

## 2026-10-21: T-118 technique video links

- Each exercise card and records page has "Watch how". It opens a YouTube search for good form.
- DK chose search links for all exercises over hand-picked videos.
- No database change.
- Tests: `src/training/techniqueVideos.test.tsx` (3).

## 2026-10-20: T-117 assisted machines

- Assisted pull-ups and dips treat the weight as help. Less help is progress.
- Records show least help. Advice takes help away when every set hits the top of the range.
- The graph shows help, and warm-ups and plateau advice are skipped.
- No database change.
- Tests: `src/engine/assisted.test.ts` (5), `src/training/assisted.test.tsx` (2).

## 2026-10-20: T-116 workout clock

- A clock starts at the first set and counts up.
- Keeping the screen on was dropped. DK wants the phone to sleep as usual.
- No database change. The start time lives only on the phone.
- Tests: `src/training/workoutClock.test.tsx` (3).

## 2026-10-20: T-115 browse exercises by muscle

- The exercise picker has a row of muscle chips, like Chest and Biceps, each with a count.
- A chip shows only that muscle's exercises. It works with the search.
- No database change.
- Tests: `src/training/browseByMuscle.test.tsx` (4).

## 2026-10-20: T-114 cardio sets

- "+ Add cardio" in a workout picks from 10 moves, like treadmill, bike and rower.
- Each entry takes a time and, for most moves, a distance. It shows the speed.
- Records show the farthest, longest and fastest. Cardio never counts as muscle sets.
- Migration `20261125000000_cardio_sets.sql` adds `duration_sec` and `distance_km` to `set_logs`.
- Tests: `src/engine/cardio.test.ts` (4), `src/db/cardioSets.test.ts` (1), `src/training/cardioSets.test.tsx` (4).

## 2026-10-20: T-113 copy a past workout

- "Copy a past workout" in a workout lists the last 90 days. Pick one and tick the exercises.
- Their sets fill the boxes set by set. Nothing is logged until the person taps "Log set".
- No database change.
- Tests: `src/training/copyWorkout.test.tsx` (4).

## 2026-10-20: T-112 exercise settings

- Each workout card has "Settings": own weight step, rest time and machine or seat notes.
- The + and − buttons, rest timer, warm-ups and weight advice use them. The card shows the notes.
- Migration `20261124000000_exercise_settings.sql` adds `exercise_settings` and adds it to "Download my data".
- Tests: `src/training/exerciseSettings.test.tsx` (4), `src/db/exerciseSettings.test.ts` (1).

## 2026-10-20: T-111 myo-reps

- New "Myo-reps" set tag. The person enters the start set and mini-sets like "5 4 4".
- One set is saved with the total reps and the mini-sets. Records and progress use the start set.
- Migration `20261123000000_myo_reps.sql` allows the tag and adds `set_logs.mini_reps`.
- Tests: `src/training/myoReps.test.tsx` (3), `src/db/myoReps.test.ts` (1).

## 2026-10-20: T-110 skip a workout day

- Plans show the next day. "Skip" saves a skip with an optional reason, and the plan moves on.
- A skip counts for the block week but not as training. The week review lists skips.
- Migration `20261122000000_skip_day.sql` adds `workout_sessions.skipped` and `skip_reason`.
- Tests: `src/training/skipDay.test.tsx` (5), `src/db/skipDay.test.ts` (1).

## 2026-10-20: T-109 block controls

- Each plan has a "Block" screen. Pick 3 to 7 hard weeks, take the light week now, or start the next block.
- The next block starts at week 1 on the same plan, with only the swaps ticked.
- In a light week, traps and forearms exercises can be skipped.
- Plans now save their hard weeks. Migration `20261121000000_block_hard_weeks.sql` keeps it 3 to 7.
- Tests: `src/training/blockControls.test.tsx` (4), `src/db/blockHardWeeks.test.ts` (1).

## 2026-10-20: T-108 pain per exercise

- The feedback sheet asks "Something hurt" for each exercise done, not each muscle.
- The week review names the lift that hurt and suggests a similar one. The plan changes only when accepted.
- Migration `20261120000000_pain_per_exercise.sql` adds `muscle_feedback.hurt_exercises`.
- Tests: `src/training/painPerExercise.test.tsx` (4), `src/db/painPerExercise.test.ts` (1).

## 2026-10-20: library updates (from Dependabot #114)

- Dependabot's 7 updates failed the type check. `@types/node` came only through an older package.
- Added `@types/node` 22 to match Node 22. PGlite stays at 0.3: 0.5 made database tests time out.
- No app change. All tests, lint, build and the audit pass.

## 2026-10-20: T-107 block weeks by workouts done

- The block week now counts workouts done, as RP does. A missed day waits.
- One week is one workout for each plan day. Empty workouts don't count.
- A coach who starts a client at week 3 now starts it today at week 3.
- Database: `20261119000000_block_start_week.sql` adds `block_start_week`. Offline, weeks fall back to days.

## 2026-10-20: T-122 teens follow the adult rules

- DK asked which teen limits a law or store rule needs. Only the parent's yes (DPDP Act).
- So "Lose fat" is now offered to teens, with the same safe paces as adults.
- Teens can have a coach after a parent says yes. Coaches still must be 18 or older.
- Database: `20261118000000_teen_coach.sql` drops the "no coach under 18" trigger. The privacy policy line is gone too.

## 2026-10-20: T-105b fix for a teen's birth date

- DK found it: a birth date under 18 showed "Couldn't save", and setup still went on.
- Cause: setup saved the whole profile and health answers. The database blocks a teen's answers until a parent says yes.
- Now Next and Skip save only the birth date first, then show the parent page. The red message clears on the next try.
- No database change. Tests: `src/App.test.tsx` (1 new, 1 updated with a store that acts like the database).

## 2026-10-19: training tasks from the RP and FitNotes research

- DK asked for tasks from the two studies. Notes: `trackmefit-notes/rp-app-research.md` and `fitnotes-research.md`.
- New tasks T-107 to T-121, most useful first. T-107 fixes missed days moving the block week.
- T-082g and T-082h now follow RP more closely. The block-week item moved from T-046 to T-107.
- Left out: things we already do better (rest timer, supersets, units, plateau rule, offline logging).

## 2026-10-19: T-106 history and graph for each exercise

- Ideas from FitNotes, as DK asked. Each exercise now has Records, History and Graph.
- History lists every workout, newest first, with each set. A 🏆 marks new records.
- The graph can show six things, over 1 month to all time. Tap a day to see its sets.
- During a workout, each exercise has a History link. Back keeps what you typed.
- No database change.

## 2026-10-19: T-105 age asked in About you

- New people no longer see the "One question first" page. "About you" asks the date of birth and saves it on Next.
- "Skip setup" asks for the date of birth first. Coaches still see the short age page.
- Only under-18s see the parent page, now with five short steps that name the Me tab.
- No database change. Tests: `src/profile/Onboarding.test.tsx` (2), `src/App.test.tsx` (1 new).

## 2026-10-19: T-104 missed days on Progress

- "Missed a day? Add an earlier weight" lets people pick a day and save that day's weight.
- The measurements form has a Day field too. Days from a year back up to today work.
- No database change. Tests: `src/progress/Progress.test.tsx` (3).

## 2026-10-19: T-101d new look on every screen

- The top of each page shows the date and a greeting, with a round picture that opens Me.
- Tabs are now Today, Workouts, Progress and Me. Me holds Your details, the account parts and Sign out.
- Meals sit in one card, and a floating Add food button picks the meal by the time.
- Your details, Me, Progress and Clients use cards. No database change.
- The food search now loads when first opened, so the first load stays under 140 KB.

## 2026-10-19: T-101c new look, part 2 (screen layouts)
- Colours: Ocean blue on a Pearl grey page, as DK picked. Saffron is gone. The icon is blue too.
- Main tabs moved to the bottom, with icons.
- Food: "Left for the day" is now a calorie ring with bars for protein, carbs and fat. Going over is plain words, not red.
- Food: "X of 7 days logged this week." shows once food is logged. The week starts on Monday.
- Meals, exercises, plans and the weight trend sit on cards. The rest timer uses the accent colour.
- No migration. Spec: [T-101c](../specs/T-101c-layouts.md).
- Tests: `src/log/week.test.ts` (2), `src/log/FoodLog.test.tsx` (2).

## 2026-10-19: T-101b Calm Saffron look, light or dark
- DK picked Calm Clinic in Saffron from the sample designs.
- Every colour is now a token in `src/index.css`, with light and dark sets. The per-file dark rules are gone.
- Account, Look: "Phone setting", "Light" or "Dark". Saved on this phone only, and set before the app draws.
- DM Sans font, served from our own site. App icon and phone bar colour are saffron.
- Workouts: the second buttons now share the dashed button look.
- No migration. Spec: [T-101b](../specs/T-101b-look.md).
- Tests: `src/settings/theme.test.ts` (3), `src/account/Account.test.tsx` (1).
- Next: T-101c brings the screen layout from the sample designs.

## 2026-10-19: T-101 kg or lb for gym weights
- Account, Units: "Gym weights in" kg or lb. Saved with the account.
- In lb, training screens show and take lb: sets, last time, suggestions, warm-ups, records and the plate calculator (45 lb bar, lb plates).
- Sets stay saved in kg, so engines and coaches need no change. Body weight stays in kg.
- The light or dark choice moved to T-101b, to build with the new look.
- Migration: `20261117000000_weight_unit.sql` (DK runs it before merging).
- Tests: `src/engine/units.test.ts` (2), `src/account/Account.test.tsx` (1), `src/training/Workouts.test.tsx` (1), `src/db/weightUnit.test.ts` (1).
- The new food and recipe forms now load when first opened, to keep the first download under 140 KB.

## 2026-10-19: T-096 choose what your coach sees
- Under Your coach, two switches: "Progress photos" and "Health answers". Both start off and save at once.
- The coach sees "Not shared" for parts the client keeps private. An ended link turns both off.
- Health answers moved from `profiles` to a new `health_answers` table, so the database hides them from a coach.
- Migration: `20261116000000_coach_shares.sql` (DK runs it before merging).
- Tests: `src/db/coachShares.test.ts` (3), `src/coach/ClientView.test.tsx` (2), `src/coach/YourCoach.test.tsx` (1); `src/db/rls.test.ts` and `src/profile/profile.test.ts` updated.

## 2026-10-19: Google users add a password (T-091b)
- Account, Sign-in and security: a Google user taps "Add a password". We email a code first, then they type the code and a new password twice.
- Uses Supabase `reauthenticate()` and `updateUser({ password, nonce })`. A wrong or old code says to ask for a new one.
- No migration. Spec: [T-091b](../specs/T-091b-google-password.md).
- Tests: `src/account/Security.test.tsx` "Google users add a password (T-091b)" (3).

## 2026-10-19: T-098 public page on deleting an account
- `/delete-account.html` says how to delete in the app, or by email to trackmefit5@gmail.com, and what is removed.
- The privacy page links to it. It works offline like the privacy page. This is the link Google Play asks for.
- Tests: `build/privacyPage.test.ts` "delete account page (T-098)" (1), `src/pwa.test.ts` (2 extended).

## 2026-10-19: T-103 "I want to coach"
- Adults who aren't coaches see "Coach other people" on the Account page and can ask once.
- The owner sees "Wants to coach" under Requests. "Make coach" makes them a coach, answers and logs it.
- Someone with a coach must end that link first. The new coach goes through the usual check.
- Migration: `20261115000000_coach_requests.sql` (DK runs it before merging, after #101's).
- Tests: `src/db/coachRequests.test.ts` (3), `src/account/Account.test.tsx` (2), `src/admin/Requests.test.tsx` (1).

## 2026-10-19: T-086 one age rule, with a parent's yes
- Everyone answers their date of birth once, before anything else. Under 13 can't go on.
- From 13 to 17, a teen shows a code. A parent types it under Account, with their own adult account, and says yes. They can take it back.
- Until a parent says yes, the database refuses a teen's new data. Teens can't link to a coach. Coaches must be 18.
- Under 18, the engine never suggests eating less.
- Migration: `20261114000000_age_rule.sql` (DK runs it before merging).
- Tests: `src/db/ageRule.test.ts` (4), `src/App.test.tsx` (3), `src/family/FamilyPart.test.tsx` (2), `src/profile/profile.test.ts` (1).

## 2026-10-19: T-089 privacy page contact and rights
- The privacy page shows trackmefit5@gmail.com and says Track Me Fit answers.
- It says how to complain to the Data Protection Board, how to take back consent, and what a coach sees.
- T-097 (support sign-ins in the download) is dropped: DK said no on 19 Oct 2026.
- Tests: `build/privacyPage.test.ts` "privacy contact and rights (T-089)" (2).

## 2026-10-19: T-099 first steps for a new coach
- A new coach sees three steps: fill in your details, we check you, invite a client.
- Each is marked Done, Now or Next, and says what it means for clients.
- An approved coach with no clients sees the steps on the invite step; they go once a client joins.
- Tests: `src/coach/CoachStatus.test.tsx` "first steps for a new coach (T-099)" (3).

## 2026-10-19: Coaches change their own details (T-093)

- Approved coaches now see "Your coach details" under their clients. They can change their name, phone, city, years, link and certificates.
- Saving keeps the status Approved.
- Tests: 1 in `src/coach/CoachStatus.test.tsx`, 1 in `src/db/coachApproval.test.ts`.

## 2026-10-19: Coach codes list (T-095)

- The Clients tab lists codes not used yet, with the day each ends.
- Cancel stops a code, for one sent to the wrong person.
- Tests: 1 in `src/coach/Clients.test.tsx`, 1 in `src/db/coach.test.ts`.

## 2026-10-19: Tell the other side when a coach link ends (T-094)

- A client whose coach ended the link sees "Kiran ended your coaching on 12 Nov. Your data stays yours."
- A coach sees "Asha stopped sharing on 12 Nov." for 30 days.
- The database keeps who ended a link and when. Nobody can change it by hand.
- Migration: `20261113000000_link_ends.sql`.
- Tests: 2 in `src/coach/YourCoach.test.tsx`, 1 in `src/coach/Clients.test.tsx`, 1 in `src/db/coach.test.ts`.

## 2026-10-19: One tidy Account page (T-092)

- The Account page now has five parts in order: Your details, Sign-in and security, Your coach, Your data and privacy, Delete my account.
- "Your coach" shows who sees your data and since when. It links to the Progress tab to join or stop.
- Tests: 2 in `src/account/Account.test.tsx`.

## 2026-10-19: Sign-in and security (T-091)

- The Account page shows your email and how you sign in.
- Change your password: type the old one first. Change your email: we send a link to both.
- Google users see a note to change their password with Google.
- The sign-in screen now loads only when shown, so the main file stays under 140 KB.
- Tests: 3 in `src/account/Security.test.tsx`.

## 2026-10-19: Sign out on all devices (T-090)

- "Sign out" now signs out this phone only. Before, it signed out every device.
- The Account page has "Sign out on all devices", for a lost phone. It asks first.
- Tests: 2 in `src/account/Account.test.tsx`, 1 updated in `src/App.test.tsx`.

## 2026-10-19: Ask before sharing with a coach (T-087)

- Typing a code now shows the coach's name and a list of all they will see, health answers too.
- Nothing is shared until "Share with ...". Cancel keeps the code for later.
- The time of the yes is saved and shown as "Sharing since". Nobody can change it.
- Migration: `20261112000000_coach_consent.sql`.
- Tests: 2 new and 1 updated in `src/coach/YourCoach.test.tsx`, 1 in `src/db/coach.test.ts`.

## 2026-10-19: Choose a new password (T-085)

- The "Forgot password" link now opens "Choose a new password". Before, it only signed the person in.
- Same rule as sign-up. The two boxes must match. "Not now" keeps the old password.
- Tests: 3 in `src/auth/newPassword.test.tsx`.

## 2026-10-19: Ended coach links stay ended (T-088)

- A client could set an ended coach link back to active, with no code. Now a trigger refuses it.
- Joining again with a new code still works. Ending still works.
- Migration: `20261111000000_client_ends_only.sql`.
- Tests: 1 in `src/db/coach.test.ts`.

## 2026-10-19: Account and access study

- Studied sign-in, settings, coach sharing and privacy against Supabase docs, the DPDP Act and Rules, and other apps.
- Found 4 fixes: "Forgot password" never sets a new password, setup allows age 13 against an 18+ policy, coach sharing has no clear yes, and a client can reopen an ended coach link.
- Added T-085 to T-103 (except T-104, merged into T-091) to the to-do list, fixes first.
- Study: `trackmefit-notes/user-access-study.md` (project files).

## 2026-10-19: Your details page (T-084)

- "Your details" now opens a page with the sign-up answers, part by part.
- Each part has a Change button that opens that step. Saving comes back to the page.
- "Suggest targets and meals" gives new suggestions at any time. Nothing changes until accepted.
- Coaches see "About this client" with the client's answers, read only.
- Tests: 2 in `src/profile/summary.test.ts`, 2 in `src/coach/ClientView.test.tsx`, 1 new and 3 updated in `src/App.test.tsx`.

## 2026-10-19: Stretch moves (T-082i)

- 49 built-in moves are tagged as training the muscle when it is stretched.
- Starter plans now start with seated leg curls, overhead triceps moves and incline curls.
- Swap ideas pick a stretch move first, with the same kit when there is one.
- A plan reason says why. The edge is small, so it is a preference only.
- Tests: 4 in `src/training/stretch.test.ts`, 1 updated in `src/training/starterPlan.test.ts`.

## 2026-10-19: Plateau check (T-082e)

- Each exercise checks its last sessions for a plateau: 3 in a row with no new best.
- A missed target gives one lighter session, 10% off.
- Few sets for the muscle says to add a set. Otherwise it names a similar exercise for the next block.
- Each exercise now reads its last 6 sessions.
- Tests: 5 in `src/engine/plateau.test.ts`, 1 in `src/training/Workouts.test.tsx`.

## 2026-10-19: Back after a break (T-082f)

- After 10 or more days off an exercise, the suggested weight starts lighter.
- 10 to 20 days: 10% lighter. 21 to 42 days: 20%. 43 or more: 30%.
- Reps stay as last time, inside the range. The reason says how many days off.
- The light week choice moved to its own task, T-082n.
- Tests: 5 in `src/engine/afterBreak.test.ts`, 1 in `src/training/Workouts.test.tsx`.

## 2026-10-19: Weekly sets per muscle (T-082d)

- The plan editor shows "Sets each week": each trained muscle with its sets, most first.
- Each muscle reads low, good, high or too many, against the engine's limits, with the range to aim for.
- Helper muscles count as half a set. The list changes as you change sets.
- Tests: 3 in `src/engine/volume.test.ts`, 1 in `src/training/Workouts.test.tsx`.

## 2026-10-19: Warm-up sets (T-082c)

- Each exercise shows warm-up sets before the first working set, as buttons.
- Big lifts build up: the bar, then 50, 70 and 85% of the working weight, rounded to plates.
- A muscle already trained today gets one set, or none for a small move.
- Tapping a warm-up fills the set and tags it. After logging it, the working weight comes back.
- Tests: 5 in `src/engine/warmup.test.ts`, 1 in `src/training/Workouts.test.tsx`.

## 2026-10-18: Weight steps from reps left (T-082b)

- The next weight now uses the reps left you log, not just the reps you did.
- 2 or more reps left above the week's aim: the weight goes up now, and the reason says why.
- Fewer reps left than the aim: same weight and reps next time.
- With no reps left logged, nothing changes. With no plan, the aim is 2.
- Tests: 5 in `src/engine/repsLeft.test.ts`.

## 2026-10-18: Four more muscles (T-082a)

- Research for T-082 is in `trackmefit-notes/training-research.md`: RP Strength, other apps and the studies. It split T-082 into T-082a to T-082m.
- New muscles: front delts, forearms, inner thighs and neck. Each starts at 0 sets, so no plan adds them on its own.
- Front raises now count for front delts, not side delts. Shoulder presses give front delts half sets.
- 30 new moves, like wrist curls, the hip adduction machine and neck work. The list has 437.
- Migration `20261110000000_more_muscles.sql` widens the muscle checks.
- Tests: 4 in `src/training/moreMuscles.test.ts`, 1 in `src/db/moreMuscles.test.ts`.

## 2026-10-18: 409 gym exercises (T-081)

- The exercise list grew from 71 to 409, in `src/training/exerciseLibrary.ts`.
- Every muscle has at least 10 moves, with more than one kind of equipment.
- Search knows gym names like "stiff leg", "EZ bar", "pec fly", "preacher" and "hip thrust".
- Old ids stay the same, so past sets and plans still work.
- The list loads with the Training tab, not at start. The main file stayed at 139.2 KB.
- Forearm, neck and inner thigh moves wait for T-082, when the engine counts those muscles.
- Tests: 4 in `src/training/exerciseLibrary.test.ts`. Older tests now use names not in the list.

## 2026-10-18: Coach meal plans (T-078)

- The client page has a Meal plan part: size, who set it and when, and "Change meal plan" or "Make a meal plan".
- The coach uses the client's own editor, with the client's food rules, targets and weight.
- The client's Food tab says "Changed by your coach" on a plan the coach saved.
- No migration: the database already let the active, approved coach save, and records who saved.
- Tests: 3 in `src/coach/ClientMealPlan.test.tsx`, 1 in `src/log/TodayPlan.test.tsx`, 1 in `src/db/coach.test.ts`.
- New tasks: T-080 (coach makes an exercise), T-081 (400–500 exercises) and T-082 (training research and engine), as DK asked.

## 2026-10-18: Privacy policy (T-077)

- New page `/privacy.html`, made by the build from the words in `src/legal/privacy.ts`. It needs no sign-in.
- It covers what we keep, why, who sees it, where, your rights, how long, age and contact.
- It says support may sign in as you to fix a problem, as decided for T-042a4.
- Links on the sign-in and sign-up screens and on the Account page.
- The service worker now keeps plain pages apart, so the app's offline page stays the app.
- Tests: 2 in `build/privacyPage.test.ts`, 1 in `src/auth/SignIn.test.tsx`, 1 in `src/account/Account.test.tsx`, 1 in `src/pwa.test.ts`.
- DK: pick a contact email for `CONTACT_EMAIL`. Use `https://<your site>/privacy.html` in both store forms.

## 2026-10-18: Open button for clients (T-079)

- Each client on the Clients tab has a green "Open" button, with a line that says what it is for.
- DK had not seen that the client's name was a button.
- Tests: 1 in `src/coach/ClientView.test.tsx`.

## 2026-10-18: Data requests (T-042a5)

- New migration `20261109000000_data_requests.sql`: `data_requests`, `export_my_data`, `prepare_delete_me`, `admin_requests` and `admin_close_request`.
- Fixed: deleting a coach failed when they had set a client's targets, plans or replies. Those rows now stay with the client, with no coach name.
- New Account page from the top bar: download all my data, ask for a change, and delete my account.
- New Edge Function `delete-account`: checks the caller, removes their photos, then the sign-in. Admins must be removed as admin first.
- `admin-account` now removes a coach's certificate photos too.
- New Requests page for owners: open requests oldest first, days left out of 90, closed with an answer that is logged.
- The admin log keeps who an admin acted on, even after that account is deleted.
- Tests: 5 in `src/db/dataRequests.test.ts`, 4 in `src/account/deleteFunction.test.ts`, 4 in `src/account/Account.test.tsx`, 2 in `src/admin/Requests.test.tsx`.
- New tasks: T-078 (coach meal plans) and T-079 (clearer Open button for clients).
- DK: run the migration, deploy `delete-account`, and redeploy `admin-account`.

## 2026-10-18: View as a person (T-042a4)

- New migration `20261108000000_view_as.sql`: `view_sessions`, `admin_start_view` and `admin_end_view`.
- New Edge Function `admin-view`: the database checks and logs first, then it makes a one-time sign-in for the person.
- The People page has "View as them". The owner is signed in as the person with full access, as DK decided.
- An orange bar and frame show during a view. Exit, or 30 minutes with no activity, signs the owner back in.
- Admins, your own account and unconfirmed accounts can't be viewed.
- Tests: 3 in `src/db/viewAs.test.ts`, 1 in `src/admin/viewFunction.test.ts`, 5 in `src/admin/ViewBar.test.tsx`.
- DK: run the migration and deploy `admin-view`. The privacy policy (T-077) must say support may sign in.

## 2026-10-18: Coach approval (T-042a3)

- New migration `20261107000000_coach_approval.sql`: coach statuses, the Coach approval switch, coach details and certificate photos, owner functions.
- The switch starts off, so new coaches start Approved as today. Coaches working now stay Approved when it turns on.
- Only an Approved coach makes codes, takes clients, reads or changes client data, or chats. The database checks it.
- Coaches who are not Approved see their status, the owner's note, and a details form on the Clients tab.
- A paused coach's clients are told, and keep all their own data.
- Owners get a Coaches page: lists by status (Waiting oldest first), details with photos, decisions, client limit and the switch. Each writes one log row.
- Tests: 9 in `src/db/coachApproval.test.ts`, 5 in `src/coach/CoachStatus.test.tsx`, 3 in `src/admin/Coaches.test.tsx`.
- Left open: the email at each decision (T-042a3b) needs an email service.
- DK: run the migration before merging.

## 2026-10-18: People page (T-042a2)

- New migration `20261106000000_admin_people.sql`: search people, account actions, end a coach link, change role.
- New Edge Function `admin-account` for block, unblock, delete and the confirm email. The service key stays on the server.
- The database checks the owner and the second step and writes the log row first. Only then does the function act.
- Admins can't be blocked or deleted. A coach with clients can't lose the coach role.
- The People page lists account facts only, 50 at a time, with search and Show more.
- Tests: 5 in `src/db/admin.test.ts`, 4 in `src/admin/accountFunction.test.ts`, 4 in `src/admin/People.test.tsx`.
- DK: run the migration and deploy the function before using the page.

## 2026-10-18: Admin access (T-042a1)

- New migration `20261105000000_admin_access.sql`: `user_roles` (content, owner), `is_admin()`, `admin_log`, and team functions.
- Every admin rule needs the second step (a code app, Supabase TOTP). A stolen password alone does nothing.
- Every admin action writes one log row with a reason. Triggers stop anyone changing or deleting the log.
- There must always be one owner, so nobody locks everyone out.
- The Admin tab shows only for admins. It sets up the code app, then asks for a code each sign-in.
- Owners get the Admin team page: add, change and remove admins.
- DK adds the first owner once in the SQL editor (line at the top of the migration).
- Tests: 7 in `src/db/admin.test.ts`, 5 in `src/admin/Admin.test.tsx`.
- Next: People page and the account Edge Function (T-042a2).

## 2026-10-18: New plan foods (T-068a2)

- Added besan, sattu, hung curd, skimmed milk, skimmed milk powder and low-fat paneer to the meal plan.
- New protein picks: low-fat paneer, hung curd and skimmed milk, besan and sattu.
- Low-fat paneer uses the Amul High Protein Paneer label from amul.com: 170 kcal, 25 g protein, 4 g carbs, 6 g fat.
- Ingredients can now carry label values directly, marked as a label source.
- No sattu label was found online. It uses USDA raw chickpeas until DK sends a pack photo.
- Hung curd uses USDA low-fat Greek yogurt.
- Foods of one kind (milk and skimmed milk) are not added to one meal together.
- Tests: 4 new in `src/engine/mealPlan.test.ts`, 1 new in `src/food/indian/resolve.test.ts`, 1 updated in `src/profile/planFoods.test.ts`.
- Open: check the Amul pack by hand; a sattu label photo.

## 2026-10-17: Picks first, then other foods (T-068e)

- DK: use the person's picks first; if they are not enough, use any other food.
- When picks can't reach the protein target, the plan now adds other allowed protein foods, leanest first.
- Whey is never added unless the person picked it.
- Each added food says why, and a note names them. Suggestions no longer list foods already in the plan.
- Veg-day swaps go: picks, then paneer, toor dal, soya and tofu, then any other allowed protein food.
- Tests: 1 rewritten and 1 new in `src/engine/mealPlan.test.ts`.

## 2026-10-17: Weekly check (T-067d)

- Last of the five diet engine parts. Spec `specs/T-067d-weekly-check.md`.
- Before each step, the app looks at the average weight over the last 14 days.
- If weight already falls at the chosen pace, the Food tab says to stay for now. "OK" hides it for a week.
- After 21 days of weigh-ins and 14 days of food logs, it learns the real burn. The goal level moves with it, within the same caps and floors.
- One range query reads the last 21 days of food. No tables change.
- Tests: 5 in `src/engine/steps.test.ts`, 1 in `src/profile/profile.test.ts`, 1 in `src/targets/TargetsFood.test.tsx`.

## 2026-10-17: How your plan works (T-076)

- Spec `specs/T-076-how-your-plan-works.md`. Unparked from the later list, as agreed with DK.
- Setup now shows three short cards under the suggested targets, one at a time.
- They say why week 1 is not a cut, why fried food and sweets stay out, and why early loss is mostly water.
- Plans with no weekly steps show only the clean food card.
- Tests: 3 in `src/profile/HowPlanWorks.test.tsx`, 1 in `src/profile/Onboarding.test.tsx`.

## 2026-10-17: Clean meal plan (T-068b)

- Fourth of the five diet engine parts. Spec `specs/T-068b-clean-meal-plan.md`.
- Each main meal now has one cereal base (roti, rice, oats or sooji). Lunch can have roti and rice.
- At most one dal per meal. Dinner uses a different protein food from lunch.
- Amounts come in whole steps: 1 roti, ½ katori rice, 1 egg, 1 katori curd. No more 15 g of rice.
- The usual day sets which foods are used, not how much. Sugar goes only with milk.
- Big calorie targets add rice at dinner, then oil up to ICMR's level, then curd, milk or peanuts as a snack.
- "Close enough" is now 8 % of calories, since a whole roti is about 100 kcal.
- Atta goes up to 240 g a day and oil to 15 g a meal for big targets.
- The plan screen says fried snacks, sweets and cold drinks stay out.
- T-068a units are folded in. New foods (besan, sattu, low-fat paneer and others) moved to T-068a2.
- Tests: 9 new in `src/engine/mealPlan.test.ts`, 1 in `src/profile/Onboarding.test.tsx`, and updated plan tests.

## 2026-10-17: Protein, carbs, fat and fibre (T-068c)

- Third of the five diet engine parts. Spec `specs/T-068c-protein-carbs-fat-fibre.md`.
- Protein is 1.4 g per kg from day 1, down from 1.6. From BMI 25 it uses the weight at BMI 25.
- Carbs never drop below 130 g and 40 % of calories. Fat goes down first, then protein, to 1.2 g/kg at least.
- The plan now shows a fibre goal: 14 g per 1,000 kcal, at least 25 g.
- The old protein and macro helpers in `src/engine/diet.ts` were replaced by `src/engine/nutrients.ts`.
- Tests: 5 in `src/engine/nutrients.test.ts`, 1 in `src/profile/profile.test.ts`.

## 2026-10-17: Calorie steps (T-067a)

- Second of the five diet engine parts. Spec `specs/T-067a-calorie-steps.md`.
- Losing weight now starts at the app's own burn number, not with the full cut on day 1.
- Calories go down 250 kcal a week to the goal level. The cut is capped at 25 % of the burn and 750 kcal.
- Setup shows each week's calories. After 7 days, the Food tab offers the next step; it changes only on "Use it".
- No migration: each step is a new suggested target.
- Tests: 5 in `src/engine/steps.test.ts`, 2 in `src/profile/profile.test.ts`, 1 in `src/profile/Onboarding.test.tsx`, 2 in `src/targets/TargetsFood.test.tsx`.

## 2026-10-17: Simpler words (T-075)

- DK asked for words a 5th grader can follow. Spec `specs/T-075-simpler-words.md`.
- Sentences are now 12 words or fewer, down from 20. About 55 messages were split or reworded.
- A new check keeps each file at school grade 5 or lower. Thirteen more hard words are banned.
- "Typical day" is now "usual day". `docs/words.md` has the new rules.
- DK agreed to every pick in the plan's open questions, and cut the diet build to five parts.
- Tests: 3 in `src/words.test.ts`, plus updated wording in the tests that check messages.

## 2026-10-17: Safe paces (T-071)

- First step of the new diet engine plan, after DK's diet feedback. Spec `specs/T-071-safe-paces.md`.
- Underweight people aren't offered "Lose", and see why. Below BMI 17 no targets are suggested; the app asks them to see a doctor.
- "Faster" loss shows only from BMI 25. A saved pace is kept within 1%, 0.75% or 0.5% of weight a week, by BMI.
- Added the diet engine plan to the To do list.
- Tests: 3 in `src/profile/profile.test.ts`, 1 in `src/profile/Onboarding.test.tsx`.

## 2026-10-15: Change your details (T-070)

- DK asked that sign-up answers can be changed at any time. Spec `specs/T-070-your-details.md`.
- "Your details" at the top opens the setup steps with the person's answers and latest weight filled in.
- "Save and close" saves on any step and keeps the targets. The last step offers new targets, used only on "Use these targets".
- A changed weight is saved as today's weigh-in; an unchanged one adds nothing. "Cancel" changes nothing.
- Next: the stronger diet engine, with plans that change week by week.
- Tests: 3 in `src/App.test.tsx`.

## 2026-10-15: Client limit per coach (T-026i)

- Last part of the coach dashboard (T-026), which is now done. Spec `specs/T-026i-client-limit.md`.
- Each coach can have up to 30 active clients for now. The admin pages (T-042) will change it per coach.
- A full coach can't make a new code. A code made earlier says the coach is full, and it still works once there is room.
- The Clients tab shows "Your clients (12 of 30)". Nobody can change their own limit.
- Migration `20261104000000_client_limit.sql`: `profiles.client_limit`, a guard trigger, `coach_has_room`, a check on new codes, and `join_coach` checks the limit.
- Tests: 1 in `src/db/coach.test.ts`, 1 in `src/coach/Clients.test.tsx`, 1 in `src/coach/YourCoach.test.tsx`.

## 2026-10-15: Weekly check-ins and side-by-side photos (T-026e)

- Fifth part of the coach dashboard (T-026), next in order. Spec `specs/T-026e-check-ins.md`.
- A person with a coach sends a weekly check-in from Progress: five scores from 1 to 5 and two notes. They can change it until the coach replies.
- The client page shows check-ins newest first, with the week's average weight and the change from the week before. The coach replies once.
- "Compare two dates" shows two photos of one pose side by side, for the person and the coach.
- Migration `20261031000000_check_ins.sql`: table `check_ins` with column-level grants, and `reply_check_in` for the coach.
- Also removed four task rows that the #55 merge had doubled.
- Left for T-026: chat, templates and a client limit.
- Tests: 3 in `src/coach/YourCoach.test.tsx`, 1 in `src/coach/ClientView.test.tsx`, 3 in `src/coach/checkIns.test.ts`, 1 in `src/progress/Photos.test.tsx`, 1 in `src/db/coach.test.ts`.

## 2026-10-15: Live chat (T-026h)

- DK asked whether chat is real time, like SignalR. Spec `specs/T-026h-live-chat.md`.
- An open chat now gets new messages and "Seen" at once through Supabase Realtime. Realtime uses the same privacy rules.
- Migration `20261103000000_live_chat.sql`: adds `chat_messages` to the `supabase_realtime` publication.
- Tests: 1 in `src/db/coach.test.ts`, 2 in `src/coach/Chat.test.tsx`.

## 2026-10-15: Program templates (T-026g)

- Next part of the coach dashboard (T-026). Spec `specs/T-026g-program-templates.md`.
- The Clients tab has "Program templates". The coach makes and edits them with the plan editor.
- On a client page, "+ Start a program" copies a template into the client's plans. The coach picks the start week, so a client can join a group partway.
- The coach's own exercises are left out of the copy, with a note, because the client can't see them.
- Migration `20261102000000_program_templates.sql`: column `workout_plans.is_template`; only coaches keep templates.
- Left for T-026: a client limit. Live chat updates come next, as DK asked.
- Tests: 1 in `src/db/coach.test.ts`, 2 in `src/coach/ClientView.test.tsx`, 2 in `src/coach/templates.test.ts`.

## 2026-10-15: Chat with the coach (T-026f)

- Next part of the coach dashboard (T-026). Spec `specs/T-026f-chat.md`.
- The person chats under "Your coach" on Progress. The coach chats on the client page.
- The Clients list shows "1 new message" for clients who wrote. "Seen" shows once the other side opens the chat.
- The latest 30 messages load first; "Show earlier messages" loads 30 more.
- The app has no alerts yet, so after sending it offers "Tell … on WhatsApp" with the message.
- Migration `20261101000000_chat.sql`: table `chat_messages`, functions `in_link` and `mark_chat_read`. A chat belongs to one coach link and closes when the link ends.
- Left for T-026: program templates and a client limit.
- Tests: 1 in `src/db/coach.test.ts`, 3 in `src/coach/Chat.test.tsx`, 1 in `src/coach/ClientView.test.tsx`.

## 2026-10-15: Email limit message (T-066b)

- DK then saw "Too many tries. Please wait a minute". Supabase's built-in email sender allows about 2 emails an hour.
- That error now says too many emails were sent this hour, and suggests Google. Other limits still say to wait a minute.
- Tests: 1 in `src/auth/SignIn.test.tsx`.

## 2026-10-15: Clear sign-up errors (T-066b)

- DK saw "Something went wrong" when creating an account, for both roles. Spec `specs/T-066b-sign-up-errors.md`.
- The likely cause is Supabase's built-in email sender, which only sends to team members. The fix there is an email sender (SMTP) in the dashboard.
- The sign-up screen now says when the email couldn't be sent or the account couldn't be set up. Unknown errors show their code.
- Tests: 2 in `src/auth/SignIn.test.tsx`.

## 2026-10-15: Coaches sign up with Google (T-066), admin tasks split up

- DK asked for Google sign-in for coaches. Spec `specs/T-066-google-coach.md`.
- "Continue with Google" now shows for coaches too. A new Google account answers one question first: "Tracking my own fitness" or "A coach".
- Migration `20261030000000_choose_role.sql`: `profiles.role_chosen` and `choose_role`, which sets the role once. Direct role changes are still refused.
- Google accounts made before this stay regular accounts; the admin People page will move them.
- `tasks/TASKS.md`: admin work split into T-042a1 to a5 and T-042c1 to c5, from the updated admin plan. Coach approval stays off until the switch is built.
- Tests: 4 in `src/auth/SignIn.test.tsx` (1 replaced), 1 in `src/db/rls.test.ts`.

## 2026-10-15: A coach edits a client's workout plan (T-026d)

- Fourth part of the coach dashboard (T-026), next in order. Spec `specs/T-026d-coach-plans.md`.
- The client page lists the client's plans with their days, and who changed each one last.
- "Edit" and "+ New plan" open the plan editor for the client. The coach can't delete a client's plan.
- While the page is open, the client's own exercises are known by name and can be picked. The coach's own come back after.
- The client sees "Changed by your coach on 15 Oct." under a plan on the Training tab.
- Migration `20261029000000_plan_changed_by.sql`: `workout_plans` gets `updated_by` and `updated_at`, filled by a trigger. It also fixes `created_by` to the signed-in person.
- Left for T-026: check-ins, chat, templates and a client limit.
- Tests: 4 in `src/coach/ClientView.test.tsx`, 1 in `src/training/Workouts.test.tsx`, 1 in `src/db/coach.test.ts`, 1 check in `src/training/training.test.ts`.

## 2026-10-15: Open a client (T-026c)

- Third part of the coach dashboard (T-026), next in order. Spec `specs/T-026c-open-client.md`.
- On the Clients tab, tapping a name opens that client's page. It shows what needs attention, daily targets, weight and the weight chart.
- It also shows food stats, workouts in the last 4 weeks and progress photos. The coach can only look at photos.
- "Change targets" lets the coach set the client's targets from today. Targets say who set them.
- No database change: the page uses the client's stores with the client's id, and the existing privacy rules allow it.
- Left for T-026: editing a client's workout plan here, check-ins, chat, templates and a client limit.
- Tests: 4 in `src/coach/ClientView.test.tsx`.

## 2026-10-15: Clients sorted by who needs attention (T-026b)

- Second part of the coach dashboard (T-026), next in order. Spec `specs/T-026b-client-attention.md`.
- The Clients tab now puts the clients who need help first. Each shows plain reasons, or "On track this week."
- Reasons: no food or weigh-in for some days, missed workouts, calories or protein off target, and weight moving against the goal or too fast.
- The rules are a pure engine, `src/engine/attention.ts`, with a weight per flag.
- Migration `supabase/migrations/20261028000000_client_summaries.sql` adds `client_summaries(today)`. It must be run in Supabase. It counts last week per client in one request, with the coach's own rights.
- Left for T-026: opening a client's screens, check-ins, chat, templates and a client limit.
- Tests: 5 in `src/engine/attention.test.ts`, 1 new and 1 changed in `src/coach/Clients.test.tsx`, 1 in `src/db/coach.test.ts`.

## 2026-10-15: Connect a coach and a client (T-026a)

- Next task in order, the first part of the coach dashboard (T-026). Spec `specs/T-026a-coach-connect.md`.
- Coaches get a Clients tab. "Invite a client" makes a code that works once for 7 days, with "Share on WhatsApp" and "Copy code".
- People enter the code under "Your coach" on the Progress tab. They then see their coach's name and what the coach can see.
- A code is used instead of searching by email, so nobody can find out who uses the app.
- One coach at a time: joining a new coach ends the old link. Either side can end the link after a confirm.
- Migration `supabase/migrations/20261027000000_coach_invites.sql` adds `coach_invites` and the `join_coach` function. It must be run in Supabase.
- Left for T-026: clients sorted by who needs attention, opening a client's data, check-ins, chat, templates and a client limit.
- Tests: 2 in `src/db/coach.test.ts`, 3 in `src/coach/YourCoach.test.tsx`, 2 in `src/coach/Clients.test.tsx`, 1 in `src/auth/SignIn.test.tsx`.

## 2026-10-15: Progress photos (T-022b)

- Next task in order; DK said "go ahead". Spec `specs/T-022b-progress-photos.md`.
- The Progress tab has a "Progress photos" section. Pick Front, Side or Back, then add today's photo.
- Photos are made smaller on the phone before upload: 1280 px on the longest side, JPEG. Redrawing drops hidden details like location.
- Photos show by date, newest first, 30 at a time with "Show older". Each can be removed. One photo per pose per day.
- Migration `supabase/migrations/20261026000000_progress_photos.sql` adds the `progress_photos` table and a private storage bucket with its rules. It must be run in Supabase.
- Only the person adds or removes photos. The person and their active coach can see them. Others can't read a file without its record.
- Left: side-by-side compare of two dates, coach view (T-026), and deleting the photo folder when account delete is built.
- Tests: 4 in `src/progress/photoStore.test.ts`, 5 in `src/progress/Photos.test.tsx`, 1 in `src/db/photos.test.ts`.

## 2026-10-15: Fasting days rolled back (T-041c)

- DK said most people eat a good amount when fasting and only avoid some foods. Marking the day is too much for now.
- Removed "Fasting today?" from the food log, the fasting parts of food stats and the dashed bars. The code is the same as before #48.
- Migration `supabase/migrations/20261025000000_drop_fasting_days.sql` drops the `fasting_days` table. It must be run in Supabase.
- T-041c is back in To do with its spec. The calorie-spreading draft stays on branch `feat/fasting-spread`.
- Tests: the 7 tests added in #48 are removed with the code; all other tests unchanged.

## 2026-10-15: Fasting days in the food log (T-041c)

- Last part of T-041. DK got a choice card; "Mark the day" was recommended and built. Spec `specs/T-041c-fasting-days.md`.
- People who fast see "Fasting today?" in the food log. A marked day keeps its targets but is left out of food averages and days on target, and doesn't break the protein streak.
- Food stats show fasting days with a dashed bar and a note.
- Migration `supabase/migrations/20261024000000_fasting_days.sql` adds the `fasting_days` table with row-level security. It must be run in Supabase.
- Left: spreading missed calories over the week (opt-in, with T-047 or T-048), and festival calendars.
- Tests: 2 in `src/engine/dietStats.test.ts`, 3 in `src/log/FoodLog.test.tsx`, 1 in `src/progress/DietStats.test.tsx`, 1 in `src/db/rls.test.ts`.

## 2026-10-15: Event date for the goal (T-041b)

- Next part of T-041, by the order of tasks. Spec `specs/T-041b-event-date.md`.
- The goal step has an optional "Event date", like a wedding or trip. It says if the target weight comes before the date. If not, it says the weight on the day and the weekly pace the target would need.
- It never changes the pace or targets, since diet targets are set by the person or coach. "Your plan" shows the same note.
- Migration `supabase/migrations/20261023000000_event_date.sql` adds `profiles.event_date`. It must be run in Supabase.
- Left: fasting days as flexible days (rest of T-041), and changing the date after signup (no profile edit screen yet).
- Tests: 5 in `src/profile/profile.test.ts`, 1 new and 1 changed in `src/profile/Onboarding.test.tsx`, 1 in `src/db/rls.test.ts`.

## 2026-10-15: Suggested workout plan (T-041a)

- DK asked if we will give RP-style plans made from the person's details, then said to go by the order of tasks. Spec `specs/T-041a-suggested-plan.md`.
- "Suggest a plan" on the Training tab starts from the onboarding answers: workouts a week, lifting experience and where you train. Each can be changed.
- The split follows workouts a week: full body for 2 or 3, upper and lower for 4, upper, lower, push, pull, legs for 5, push, pull, legs twice for 6. Each muscle is trained about twice a week.
- Exercises fit the equipment: home uses dumbbells, body weight and kettlebells; no equipment uses body weight only. Sets per muscle start from the engine's `startingSets`, 2 to 4 per exercise.
- "Use this plan" opens the plan editor, so the person can change anything. Nothing is saved until "Save plan".
- Added 8 exercises for home and no-equipment plans, such as body-weight squat, inverted row and glute bridge.
- Not done: a step at the end of signup. People with no plan see a pointer to "Suggest a plan" instead.
- Tests: 6 in `src/training/starterPlan.test.ts`, 3 in `src/training/Workouts.test.tsx`.

## 2026-10-15: "New record" during a workout (T-044b)

- DK said to go by the logical order of tasks. T-044b follows Records and progress (T-044). Spec `specs/T-044b-new-record.md`.
- When a working set beats your best, a note shows under the exercise, for example "New record: heaviest weight. Your best before was 70 kg."
- Order: heaviest weight, then best estimated one-rep max, then most reps for exercises with no weight. Sets done earlier today count, so a tie shows nothing.
- No note for warm-ups, drop sets, or the first workout with an exercise. Removing the record set removes its note. Offline, no note shows and the set still saves.
- Uses the same history query as Records and progress, once per exercise. Nothing new is stored.
- Tests: 5 in `src/engine/strength.test.ts`, 4 in `src/training/Records.test.tsx`.

## 2026-10-15: Every food shows in search (T-065)

- DK said a veg, eggetarian or Jain person shouldn't have chicken, fish or onion hidden from search: "let them see all of it". People sometimes eat outside their diet, and a hidden food looks like a missing one.
- The diet filter is gone from "Change plan > Add a food" and the usual day's "Add another food". Logging what you ate already showed every food.
- Kept: meal plans the app makes, Swap choices and the usual day's everyday rows still follow the diet, since those are the app choosing for the person. A food added by hand stays in the plan; on a non-veg-free day it is still swapped.
- Specs `specs/T-057-diet-rules.md` (criterion 8) and `specs/T-061-change-plan.md` (criteria 7, 8) updated.
- Tests: 1 new in `src/log/PlanEditor.test.tsx`, 1 changed in `src/profile/Onboarding.test.tsx`.

## 2026-10-15: Edit and remove your own exercises (T-043c)

- DK asked to add exercises that aren't listed, and to compare FitNotes and RP Hypertrophy. Adding was in T-043b; DK said "lets proceed" on editing and removing. Spec `specs/T-043-workout-logger.md`, criteria 14 to 16.
- Your own exercises have "Edit" in the exercise list. It changes the name, main muscle, equipment and one-joint flag, with the same checks as a new exercise. Keeping the same name is fine.
- "Remove from my list" hides the exercise, with "Undo". Past sets, records and plans keep it. FitNotes deletes the history instead; we don't, so a mistake never loses training.
- Migration `supabase/migrations/20261022000000_hide_own_exercises.sql` adds `custom_exercises.hidden`. It must be run in Supabase. The "write own" policy already covers edits.
- Left for later (from the FitNotes comparison): rest time, weight step and notes for each exercise, and timed or distance exercises.
- Tests: 4 in `src/training/Workouts.test.tsx`, 3 in `src/training/training.test.ts`, 1 in `src/db/rls.test.ts`.

## 2026-10-13: Records and strength graphs (T-044)

- DK said to go ahead with the suggested next task. Spec `specs/T-044-records.md`.
- "Records and progress" on the Training tab has a calendar by month. Days trained are marked, and tapping one lists its workouts.
- "Your exercises" lists every exercise done in the last year. Each one shows the heaviest weight, best estimated one-rep max, most reps, and heaviest for 1, 2, 3, 5, 8, 10 and 12 reps, with dates.
- A graph shows the best estimated one-rep max of each workout. For no-weight exercises it shows the most reps.
- The one-rep max uses the Epley formula from sets of 12 reps or fewer. Warm-ups and drop sets are left out.
- Plate calculator with Indian gym plates (25 to 1.25 kg) and a 20, 15 or 10 kg bar. Weights that can't be loaded round down. Barbell exercises in a workout show the plates for each side.
- Engine: `src/engine/strength.ts` and `src/engine/plates.ts`, pure, with reasons. Data: `summaries` (one range query) and `exerciseHistory` (up to 200 workouts) on the workout stores. Offline, the calendar uses the days kept on the phone; records need a connection.
- Migration `supabase/migrations/20261021000000_workout_indexes.sql` adds the missing indexes on `workout_sessions (user_id, performed_on)` and `set_logs`. It must be run in Supabase.
- Left for T-044b: a "New record" note during a workout.
- Tests: 7 in `src/engine/strength.test.ts`, 4 in `src/engine/plates.test.ts`, 2 in `src/training/calendar.test.ts`, 9 in `src/training/Records.test.tsx`, 2 in `src/training/training.test.ts`, 1 in `src/training/offlineStore.test.ts`, 1 in `src/db/rls.test.ts`.

## 2026-10-13: Workout logger, part 2 (T-043b)

- DK said yes to T-043b. Spec `specs/T-043-workout-logger.md`, criteria 9 to 13.
- Supersets: in the plan editor and in a session, "Superset with next" links an exercise to the one after it. Plans save the link.
- In a superset there is no rest between exercises. A "Now do X" note shows the next one. After the last exercise of the group, the longest rest of the group starts.
- Favourites: a star on each exercise in the picker. Favourites show first under "Favourites".
- Own exercises: "+ New exercise" (or "Add … as a new exercise" when nothing matches) asks for a name, main muscle, equipment and whether it works one joint. Names are checked for blanks, length and repeats.
- Data: migration `supabase/migrations/20261020000000_exercise_library.sql` adds equipment and one-joint columns to `custom_exercises`, a `favourite_exercises` table with row-level security, and `plan_exercises.superset_next`. It must be run in Supabase. Main bundle 128.7 KB. Own exercises and favourites are saved online only; logging sets still works offline.
- Tests: 6 in `src/training/Workouts.test.tsx`, 4 in `src/training/training.test.ts`, 1 in `src/training/restTimer.test.ts`, 2 in `src/db/rls.test.ts`.

## 2026-10-13: Food stats (T-062)

- DK said to go ahead with T-062 after T-061b. Spec `specs/T-062-diet-stats.md`.
- Progress has a new "Food stats" part with "7 days" and "30 days". It shows average calories, protein, carbs and fat per logged day, each next to the target, and how many logged days were on target (calories within 10%).
- It also shows the protein streak (days in a row with at least 90% of the protein target), a calorie chart with the target as a line, and the five foods logged most often.
- Today is left out of averages until it is over, and days with nothing logged are left out too. Each day is compared with the target in force that day. Quick adds count for calories but not for "most logged".
- Engine: `dietStats` in `src/engine/dietStats.ts`, pure, one pass over the entries with a `Map` per day and per food.
- Data: `LogStore.listRange` reads 30 days in one query on the `food_logs_user_day` index; `TargetStore.history` reads the targets once. Offline, the stats use the days kept on the phone. No database change. Progress chunk 4.7 KB; main bundle 128.2 KB.
- Tests: 6 in `src/engine/dietStats.test.ts`, 4 in `src/progress/DietStats.test.tsx`, 1 in `src/progress/Progress.test.tsx`, 1 in `src/log/offlineStore.test.ts`.

## 2026-10-13: Full food search in the plan and usual day (T-061b)

- DK asked why "Change plan > Add a food" offered only a short list, and why the usual day's "Add another food" didn't open the search page. Spec `specs/T-061-change-plan.md`, criteria 7 and 8.
- "+ Add a food" in the plan editor now opens the same Add food page as the meals: search every food, pick an amount, or make a new food. No quick add, since a plan needs a food. The food can be changed in amount or removed. Adding the same food again adds to it.
- Searched foods keep their diet tags, so a non-veg dish added this way is swapped out on a veg day.
- "+ Add another food" at signup opens the same page, with amounts and quick add. "Enter it yourself" stays.
- The Add food page can hide foods the diet leaves out (`excluded`); both places use it.
- Engine: `addFoundItem` in `src/engine/mealPlan.ts`; `setItemGrams` scales searched foods by weight.
- Tests: 1 new in `src/engine/mealPlan.test.ts`, 1 new and 8 updated in `src/log/PlanEditor.test.tsx`, 1 new and 1 updated in `src/profile/Onboarding.test.tsx`.

## 2026-10-13: Change the meal plan from the Food tab (T-061)

- DK asked for a way to make a new plan or change the current one after signup. Spec `specs/T-061-change-plan.md`.
- "Change plan" on the plan line opens an editor, meal by meal: change an amount in grams, swap a food, remove it, or add a food. The day's kcal and protein update at once, with a check like "This plan has 300 kcal less than your target." Changed items say "You changed this."
- "Save plan" saves a new version (the Food tab uses it from today; ticks already made stay as entries). "Cancel" keeps the old plan. A failed save keeps the editor open.
- "Make a new plan", and "Make a meal plan" when there is no plan and targets are set, use the signup protein picks with today's targets, the latest weight (asked for if none) and the usual day. Health answers that stop automatic plans still do; changing by hand is allowed.
- Engine: `setItemGrams`, `removeItem`, `addItem`, `tidyPlan` and `planCheck` in `src/engine/mealPlan.ts`, pure, with plain reasons. Editor loads on its own (1.9 KB); main bundle 127.8 KB.
- Tests: 4 in `src/engine/mealPlan.test.ts`, 8 in `src/log/PlanEditor.test.tsx`.

## 2026-10-13: Meal plan inside the meals (T-063)

- DK asked why the plan sat in its own box above the meals. Spec `specs/T-063-plan-in-meals.md`.
- Planned items now show faded under their meal (Snack under Snacks) with a tick box. A tick logs the item and it shows in the same place as a normal entry, still ticked, with "Change amount". Unticking makes it faded again. Each meal header has "Ate all of Breakfast" and so on.
- One line above the meals says "Your meal plan", its kcal and protein, "N of M eaten", and has "Ate the whole plan". Veg-day and cereal notes show under it.
- Food added by hand shows after the planned items with ✕. Totals count only what was ticked or added. No data change.
- Meal sections and entry rows moved to `src/log/MealSection.tsx`, shared by the plain day and the day with a plan. Main bundle 127.5 KB.
- Tests: 6 new and 8 updated in `src/log/TodayPlan.test.tsx`, 3 updated in `src/log/FoodLog.test.tsx`.

## 2026-10-13: Simple words across the app (T-064)

- DK: "lets keep the verbiage simple around the whole app, to make easy for indians with not much english expierence to understand". Spec `specs/T-064-simple-words.md`, rules and word list in `docs/words.md`.
- Rewrote the text on every screen and in the engine reasons: trend weight is now average weight, deload is light week (the gym word explained once), reps in reserve is reps left, "Not synced yet" is "Waiting for internet", macros is protein, carbs and fat, and deficit, surplus, sensible, roughly, moderate, regain and the idioms ("done its job", "stick to", "run down") are gone. Long sentences were split; none is over 20 words.
- `src/words.test.ts` reads the text in every source file and fails on a word from the list or a sentence over 20 words, so new screens stay simple. Code names keep their gym terms.
- Tests: `src/words.test.ts` (3); expected text updated in 10 existing test files.

## 2026-10-13: Workout logger, part 1 (T-043a)

- DK: "go by best possible approach, proceed". First part of the FitNotes-standard logger from the competitor study. Spec `specs/T-043-workout-logger.md`.
- Weight and reps are filled in from the suggestion or last time's first working set and stay after each set, so the next set is one tap. − and + move weight by the exercise's usual jump (2.5 kg barbell, 5 kg machine) and reps by one.
- A rest timer starts on every set: 2 min 30 s for big lifts, 1 min 30 s for isolation work, with −15 s, +15 s and Skip; it counts from the clock and vibrates at zero.
- Sets can be tagged warm-up, drop set or failure, and carry a note; warm-ups and drop sets are left out of "Last time" and the next-load suggestion. Each workout has notes. All of it waits and syncs offline. Migration `20261019000000_set_tags_notes.sql` (DK runs it before the merge).
- The Training and Progress tabs now load when first opened: the main bundle dropped from 137.6 to 127.3 KB.
- Added tasks from DK's questions: T-061 (change the meal plan from the Food tab), T-062 (diet stats), T-063 (planned items inside each meal instead of a separate box). T-043 split; T-043b is supersets, favourites and custom exercises.
- Tests: 5 in `src/training/Workouts.test.tsx`, `src/training/restTimer.test.ts` (2), 1 in `src/training/training.test.ts`, 1 in `src/training/offlineStore.test.ts`, 1 in `src/db/rls.test.ts`.

## 2026-10-13: Catch up to Steady (T-059c)

- Someone gaining on Catch up now gets a card on the Progress tab once their trend weight reaches a healthy BMI: Catch up has done its job, Steady keeps more of the gain as muscle, and it says how many calories a day less (2,600 to 2,300 kcal, for example).
- "Switch to Steady" saves the new pace and, when a calorie target is set, starts a lower target today with protein and fat kept. "Not now" hides the card on that phone for two weeks. Nothing changes without the tap.
- The check lives in `src/profile/steady.ts`, apart from the onboarding code, so the main bundle stays at 137.6 of 140 KB.
- Tests: 4 in `src/profile/profile.test.ts`, 2 in `src/progress/Progress.test.tsx`.

## 2026-10-13: Tick off the meal plan (T-060)

- The meal plan on the Food tab now has a tick box on each item, each meal and "Ate the whole plan". A tick logs the planned amount under the matching meal; an untick removes only the entry the tick made, never food added by hand. A meal shows part-ticked when some of it is eaten, and the plan heading says "5 of 12 eaten".
- A ticked item can have its amount changed; it stays ticked with the new calories. Veg days tick the veg items. Ticks work offline (T-027) and on any date, and nothing is logged unless ticked.
- Entries keep the plan item they came from in a new `plan_item` column (migration `20261018000000_food_log_plan_item.sql`; DK runs it before the merge so the Food tab can read the column).
- Main bundle 136.9 of 140 KB; the plan view loads on its own (1.7 KB).
- Tests: `src/log/TodayPlan.test.tsx` (8), 2 in `src/log/log.test.ts`, 1 in `src/log/offlineStore.test.ts`, 1 in `src/db/rls.test.ts`.

## 2026-10-13: Plan for ticking off the meal plan (T-060)

- DK asked whether a meal plan can be set for weeks ahead and filled in each day. Today the saved plan is one day of meals shown every day as a guide; nothing is logged from it. A plan laid out by date would go stale when targets change and would fill the log with food not eaten, so DK chose tick boxes instead: tick an item, a meal or the whole day to log it with the planned amount; untick to remove it.
- Draft spec `specs/T-060-tick-plan.md`, task T-060 added. A weekly plan with different days stays a separate, later idea.

## 2026-10-13: Workouts without a connection (T-027b)

- Second part of offline logging, so a gym with no signal works like the Food tab. Starting a workout, logging and removing sets, and the how-did-it-feel answers all work offline. Waiting sets show "Not synced yet", and the Training tab and the workout say how many entries are waiting.
- Workouts and sets get their ids on the phone. The workout is sent before its sets, a lost answer is saved once, and a workout the server refuses takes its waiting sets with it so the queue never sticks.
- The last plans, 14 viewed days, 60 exercise histories and the week review's answers are kept per account, so a planned day with "Last time" and the next-load suggestion runs offline. Editing plans and starting a block still need a connection.
- Food and workouts now share one outbox (`src/sync/outbox.ts`) and one note component. Moving it found a race: a sync asked for just as another one gave up was skipped until the next trigger; fixed and tested.
- Main bundle 136.8 of 140 KB.
- Tests: `src/training/offlineStore.test.ts` (10), 1 in `src/training/Workouts.test.tsx`, `src/sync/outbox.test.ts` (1), 1 in `src/db/rls.test.ts`.

## 2026-10-13: Food logging without a connection (T-027a)

- DK: "go as per the best possible choice"; picked offline logging first because mobile data drops often and logging is the daily habit. Spec `specs/T-027-offline-logging.md` covers food now (T-027a) and workout sets next (T-027b).
- Adds and removals now work offline. Entries show at once with "Not synced yet", and the Food tab says how many are waiting. They are sent in order when the phone is back online, when the app opens and when it returns to the front.
- Each entry gets its id on the phone, so a send whose answer was lost is saved once, not twice. An entry the server refuses outright is dropped and reported ("1 entry couldn't be saved") so the queue never sticks. Removing an entry while it is being sent removes it on the server too.
- The last 14 viewed days and the recent-foods list are kept on the phone per account, so they show offline; signing out clears them, waiting entries stay for the same account.
- Main bundle 134.9 of 140 KB.
- Tests: `src/log/offlineStore.test.ts` (12), 2 in `src/log/FoodLog.test.tsx`, 1 in `src/db/rls.test.ts`.
- Next: T-027b, workout sets offline.

## 2026-10-13: Fix white screen when opening some foods (T-038 follow-up)

- DK: opening some foods from Add food search (packaged products named by barcode, and raw foods) showed a white screen. Cause: the CSV export wrote an empty portions list as `{}` instead of `[]`, so those foods arrived in the database with an object where the app expects a list, and the amount screen crashed.
- Fixed the export (portions always JSON), re-exported both CSVs, made the app treat a non-list as no portions, and added migration `20261017000000_food_portions_fix.sql` to correct rows already imported.
- Tests: 2 more in `src/food/exportFoods.test.ts`.

## 2026-10-13: More muscle-gain paces (T-059a, T-059b)

- "Build muscle and gain weight" now offers Lean, Steady and Faster (0.25, 0.5 and 0.75 % of body weight a week; advanced lifters 0.125, 0.25 and 0.5 %), plus Catch up for underweight adults (up to 1 %, never more than 0.5 kg a week). The recommended pace is picked: Faster when underweight, Steady for healthy-weight beginners, Lean otherwise. A 50 kg beginner aiming for 60 kg now sees about 27 weeks at Faster or 20 at Catch up, instead of 40.
- Each pace says the kg a week and the extra calories a day. Overweight people get Lean and Steady; obese only Lean with a hint to try "Lose fat and build muscle". An eating disorder, diabetes or kidney disease keeps it to Lean (with a care-team note for an eating disorder); no gain pace in pregnancy; no Faster or Catch up under 18.
- Long goals start with a first milestone ("First 2 kg by 8 December") and are said in months. Calorie targets cap gain at 1 % a week, and the plan says how many calories a day it adds. The intermediate default is now 0.25 % (was 0.3 %).
- Tests: 9 in `src/profile/profile.test.ts`, 1 in `src/engine/diet.test.ts`, 4 in `src/profile/Onboarding.test.tsx`.
- Left open: T-059c (suggest Steady from Progress once Catch up reaches a healthy BMI).

## 2026-10-13: Plan for more muscle-gain paces (T-059)

- DK: the build-muscle goal shows a beginner only "Lean", so an underweight person sees a target far away. Studied the code and the evidence (Iraki 2019, Garthe 2013, Helms 2023, NHS) and wrote the draft spec `specs/T-059-gain-pace.md`: Lean, Steady, Faster, and Catch up for underweight adults (at most 0.5 kg a week), recommended by experience and BMI, with health and age limits, the extra calories in each note, and a first milestone in the goal date.
- Tasks T-059a (engine), T-059b (goal step), T-059c (Progress suggestion) added. Nothing built yet; waiting on DK's OK.

## 2026-10-13: Food search from the database (T-038)

- New migration `20261016000000_food_search.sql`: tables `foods` (our dishes and USDA) and `off_products` (Open Food Facts, ODbL, kept apart by a check), a trigram index, and functions `search_foods(q, lim)` and `foods_by_id(ids)`. Anyone can read; no app user can write.
- The database ranks exactly like the app (exact name or alias, then whole words, then word starts; ties to our dishes, then raw foods, then packaged) and also finds small typos ("panner", "chiken") after the real matches. Name and alias now rank equally, so "dahi" finds our curd before packaged dahi.
- The app searches the server as you type (150 ms wait, late answers ignored) and falls back to the bundled list when the foods are not imported yet or the server can't be reached. The person's own foods are searched on the device and shown first. Recent foods are looked up by id.
- `npm run export-foods` writes `data/export/foods.csv` (4,020 rows) and `data/export/off_products.csv` (3,547) for the Supabase import; a test keeps them equal to the bundled list.
- Tests: `src/food/finder.test.ts` (5), `src/db/foodSearch.test.ts` (4, real SQL in PGlite), `src/food/exportFoods.test.ts` (2).
- Left open: DK runs the migration and imports the two CSVs; until then the app uses the bundled list. The bundled list is still shipped as the fallback; dropping it can follow once the server path has run for a while.

## 2026-10-13: Veg days in the plan and log (T-058c)

- A veg day is one of the person's non-veg-free weekdays, or any day they mark with "Make today a veg day". On a usual veg day they can tap "I’m eating non-veg today". The choice is per date and kept on the device. DK asked not to over-customise ("people will choose as per their wish"), so there is no festival calendar, and the onboarding season question is gone.
- The Food tab now shows the saved meal plan ("Your meal plan"). On a veg day, chicken, fish and eggs are swapped for the person's veg protein picks, then paneer, dal, soya or tofu, within limits and with the reason; cereals are trimmed a little to keep calories about the same.
- Opening chicken, fish or egg to log it on a veg day shows a gentle note with veg ideas. Logging still works.
- Fixed: the plan could put more oil in one meal than its per-meal limit; extra now spills to other meals.
- Onboarding and the plan card load only when needed; main bundle about 133 of 140 KB (was 138.7).
- Tests: `src/profile/nonvegDays.test.ts` (3), 2 more in `src/engine/mealPlan.test.ts`, 6 in `src/log/FoodLog.test.tsx`.

## 2026-10-13: Meal plan screens (T-058b)

- "Your plan" now asks "Want us to suggest a day of meals?" under the targets. Yes shows the protein foods the diet allows in plain words (no eggs or chicken for a vegetarian); picking them builds the plan live with the T-058a engine. If the picks can't reach the protein target, the app says how close they get and offers diet-appropriate additions or "Use N g protein instead".
- Each meal lists its foods in raw or dry grams with the cooked hint; a Cooked button per item switches to cooked weight, and Swap changes an item for another food (same protein for protein foods, same calories otherwise, within limits). The plan total, notes and DK's suggestion note are shown. Nothing is kept until "Use this plan", and it is saved when setup finishes.
- New table `meal_plans` (migration `20261015000000_meal_plans.sql`): readable and writable by the person or their active coach, recording who saved each plan. Picks are stored on the plan row. If saving the plan fails, setup still finishes.
- No automatic plan for kidney disease, pregnancy, diabetes, an eating disorder or GLP-1 medicine; the screen suggests a coach or doctor instead.
- The plan screen is a separate 6.7 KB chunk loaded only when shown; the main bundle is 138.7 of 140 KB.
- Tests: 3 in `src/profile/Onboarding.test.tsx`, 4 swap and cooked-weight tests in `src/engine/mealPlan.test.ts`, 1 in `src/db/rls.test.ts`, 1 in `src/profile/mealPlanStore.test.ts`.
- Left open: the migration needs to run on the live database; the saved plan is not yet shown after setup (it appears with the food log work); T-058c next.

## 2026-10-13: Meal plan engine (T-058a)

- DK agreed the meal-plan spec and limits ("start with the appropriate tasks"). Built `src/engine/mealPlan.ts`, a pure engine: it turns the typical day into raw foods, keeps them within each food's per-meal and per-day limit, fills the protein gap with the foods the person picked (more of what they already eat first), fits fat and then calories with their own cereals, adds ICMR basics (400 g vegetables, 100 g fruit, oil near 27 g per 2,000 kcal, sugar at most 25 g), and splits the day into breakfast, lunch, snack and dinner with no meal above 0.55 g protein per kg. Vegetarian lunch and dinner pair a cereal with dal, dairy or soya. Every item has a reason; amounts are raw or dry grams with a cooked or piece hint ("about 230 g cooked", "about 3 roti").
- The protein check comes from the plan itself: "With these foods you can reach about X g of your Y g protein", with diet-appropriate suggestions.
- `src/profile/planFoods.ts`: 23 raw plan foods with the agreed limits, plain-word protein choices filtered by diet, and the typical-day to raw-food mapping. Values match our ingredient database; paneer, soya chunks and whey borrow USDA values (queso fresco, defatted soy flour, whey isolate) until we have Indian packet labels (T-031), and the plan says so on those items.
- Tests: `src/engine/mealPlan.test.ts` (11), `src/profile/planFoods.test.ts` (4).
- Next: T-058b screens (opt-in question, protein picks, the plan with swaps and "Use this plan").

## 2026-10-13: Diet rules and a typical day that matches the diet (T-057)

- "Non-veg" now reads "I eat everything (veg and non-veg)". People who eat non-veg or eggs can pick days (Mon to Sun) and seasons (Shravan, Navratri, Chaturmas, Ramadan fasting days, Lent) when they skip it; stored in `food_rules` as `nonveg_off:*`, no migration. Picking a vegetarian, vegan or Jain diet clears them.
- Every food in the catalogue now carries tags (meat, fish, egg, dairy, honey, root, onion_garlic): dishes from their recipe ingredients, other foods guessed from the name and marked as a guess (`src/food/dietTags.ts`).
- `src/profile/dietRules.ts` decides what a diet, the no-onion-garlic rule and milk, egg or seafood allergies leave out. The typical day shows only allowed rows (Jain and no-onion-garlic get Jain dal and sabzi), filters "Add another food" search the same way, drops counts for rows the diet no longer allows, and shows grams per portion ("1 roti, 40 g").
- Suggested targets now carry DK's note: these are only suggestions, not medical advice, the person decides, and should talk to a doctor if they have a health problem, are pregnant or take regular medicine.
- Tests: `src/profile/dietRules.test.ts` (18), 5 new in `src/profile/Onboarding.test.tsx`, grams checked against the catalogue in `src/profile/profile.test.ts`.
- Left open: packaged foods are tagged by name only (milk in a biscuit is missed until ingredient lists are read); non-veg-free days are used by the meal plan and log in T-058c.

## 2026-10-13: Specs for diet rules and the meal plan (T-057, T-058)

- DK asked for non-veg-free weekdays and seasons, an "I eat everything" option, a typical day that only shows foods the diet allows, and an opt-in suggested day of meals: start from the typical day, add the protein foods the person picks, all in grams (raw by default, cooked at times), with per-food limits and a check that the picks can reach the target.
- Wrote [specs/T-057-diet-rules.md](../specs/T-057-diet-rules.md) (agreed) and [specs/T-058-meal-plan.md](../specs/T-058-meal-plan.md) (draft for DK).
- Checked the plan against ICMR-NIN "My Plate for the Day" (raw grams per food group, sugar 25 to 30 g), Morton et al. 2018 (1.6 g/kg protein), Schoenfeld and Aragon 2018 (0.4 g/kg per meal over 4 meals) and Reed et al. 2021 (soy does not change male hormones). Changes from that check: protein per meal in g/kg instead of a percentage, vegetables, fruit, oil and sugar limits added, cereal plus pulse pairing for vegetarians, no automatic plan when the health check says see a doctor, and soya limits explained as comfort and variety, not hormones.
- Added T-057, T-058a, T-058b, T-058c.
- Tests: none yet (specs only).

## 2026-10-14: Engineering standards (T-051)

- DK asked for SDLC principles, specification-driven development, caching, data structures, architecture and other best practices, and for them to be followed from now on. Checked the project against them and wrote [docs/engineering.md](../docs/engineering.md), which `CLAUDE.md` now requires for every change.
- Spec first: `specs/` with a template; each acceptance criterion gets a test.
- CI now also runs lint, a size budget (`npm run size`, budgets in `build/checkSize.ts`) and `npm audit` for high and critical issues in app dependencies. Node is pinned to 22 (`.nvmrc`, `engines`). Added a PR template and weekly Dependabot updates.
- Caching: the service worker's cache is now named after each build, so a deploy clears the previous build's files (before, they were kept forever). `manifest.webmanifest` is no longer cached.
- Security headers on every response: no MIME sniffing, no framing, strict referrer, camera only for this site.
- Food lookups by id use a map instead of scanning 7,500 foods.
- Security update: `@supabase/supabase-js` moved from 2.45 to 2.117 in the lock file to clear an `auth-js` advisory (GHSA-8r88-6cj9-9fh5); all tests pass.
- Tests: `build/swStamp.test.ts` (3), `build/checkSize.test.ts` (4), `src/pwa.test.ts` (8), `src/food/search.test.ts` (9).
- Follow-ups: T-052 content security policy, T-053 separate preview database and CLI migrations, T-054 end-to-end tests, T-055 accessibility checks, T-056 versions and changelog.

## 2026-10-14: Competitor study and planning details (T-050)

- DK asked whether top Indian and international competitors were researched well, then for FITTR, the RP Strength engine, FitNotes and similar apps in depth, and all details needed for planning. Wrote the [Competitor Study](https://claude.ai/code/artifact/4637175c-d094-4c40-80be-e4826de7c0b3): Indian apps (FITTR, HealthifyMe, Cult.fit, Fitelo, Sugar.fit and others), nutrition apps (MyFitnessPal, MacroFactor, Cronometer, Lose It!, Noom, Carbon), workout loggers (FitNotes in depth, Strong, Hevy, JEFIT, Liftosaur and others), coaching software (Trainerize, TrueCoach, Everfit, Kahunas, Indian tools), the RP engine compared with ours, a side-by-side table, a gaps 2x2, and planning details (priorities, data, free model and costs, risks).
- Added T-043 to T-049 and updated T-018c, T-022b, T-026 and T-038 from the findings. Suggested order: T-038, T-043/T-044, T-027, T-026 with T-042a.
- Limits: Reddit was blocked from the research environment, some prices come from competitors' blogs, and India App Store prices are not labelled by plan.
- Tests: none (task list only).

## 2026-10-14: Admin dashboard plan (T-042)

- DK asked for an admin dashboard to manage the whole app: update all data, manage the application and other admin features. Researched comparable apps, Supabase admin patterns and India's DPDP Act, and wrote the [Admin Dashboard Plan](https://claude.ai/code/artifact/8810062d-8117-486a-8550-1d59ff91c52a): an `/admin` area in the app, built in three phases (T-042a safe access, T-042b food and content after T-038, T-042c running the app), with open questions for DK.
- Tests: none (task list only).

## 2026-10-14: Faster food logging (T-018b, T-019)

- Add food now opens on your often-eaten and recent foods, each with a one-tap + that logs the same amount again; tapping the name opens it to change the amount.
- Quick add: calories with optional protein, carbs and fat, and an optional name, for restaurant meals and anything without a weight.
- New food: from a label per 100 g or per serving (stored per 100 g with the serving as a portion). Impossible numbers are blocked (over 950 kcal or more macros than weight per 100 g), and calories that don't match the macros get a warning before saving. When search finds nothing, one tap creates the food with the search text as its name.
- New recipe: ingredients by raw weight from the whole database, optional cooked weight and servings, with a live per-100 g preview. Saved with the ingredient list.
- Your foods and recipes come first in search, are labelled "My food", and can be deleted under My foods (days already logged keep them). They use the existing `custom_foods` table, private to you and your coach.
- Database: `supabase/migrations/20261014000000_quick_add.sql` lets a log entry have no weight, only when it is a quick add. DK runs it in the SQL Editor before merging.
- Tests: `src/food/custom.test.ts` (10), `src/log/log.test.ts` (14), `src/food/search.test.ts` (8), `src/log/FoodLog.test.tsx` (14), `src/db/rls.test.ts` (23); whole suite 271 passing.
- Open: barcode scan and batch-cooked weighing (T-018c).

## 2026-10-13: Typical day: any food or your own entry (T-017)

- The typical-day step in onboarding was limited to 14 everyday foods. Now "+ Add another food" searches the whole food database (one usual portion, or 100 g), and "Can't find it? Enter it yourself" takes a name, calories a day and optional protein. Added foods get the same + and − counters, and the daily estimate updates as you go.
- Saved inside `current_diet` (jsonb) as `extras`, so no database change.
- Tests: `src/profile/profile.test.ts` (20), `src/profile/Onboarding.test.tsx` (9); whole suite 244 passing.

## 2026-10-13: Onboarding, suggested targets and progress (T-017, T-021, T-022)

- Researched onboarding in MacroFactor, MyFitnessPal, Noom, Cronometer, Lose It!, HealthifyMe, Fitbod, Carbon, RP and FitNotes; findings and our choices in `docs/onboarding-research.md`.
- New users see 7 short steps with a progress bar, or can skip to logging (remembered): about you with a live BMI using Indian cut-offs and an optional waist size; a health checklist whose answers change the plan (no weight-loss targets in pregnancy, gentle pace only with an eating disorder, diabetes or kidney disease, protein capped for kidney disease) with doctor notes; training (activity, days, experience, equipment); goal with a pace in % of body weight and a live goal date for an optional target weight; food habits (diet type, no onion or garlic, fasting, allergies); a typical day of eating from tap counts of everyday Indian foods, priced from our food database; and a plan with BMI, maintenance as a range, the goal date and suggested targets with every reason. Targets are saved only if the person taps "Use these targets" (stored as `suggested`); "I'll set my own" leaves them to the person or coach.
- First weigh-in and waist are saved to progress. Coaches skip onboarding. If the profile can't load, the app opens anyway.
- New Progress tab: save or update today's weight, the trend weight with its weekly change, advice against the goal (for example, losing faster than 1 % a week), a 90-day chart, recent weigh-ins with remove, and body measurements with the change since the first.
- Database: `supabase/migrations/20261013100000_onboarding.sql` adds the new profile columns; DK runs it in the SQL Editor before merging.
- Tests: `src/profile/profile.test.ts` (17), `src/profile/Onboarding.test.tsx` (8), `src/progress/progress.test.ts` (16), `src/progress/Progress.test.tsx` (4), `src/App.test.tsx` (5), `src/db/rls.test.ts` (+2); whole suite 240 passing.
- Open: progress photos and strength trends (T-022b); using the food habits in search and the food log (T-041).

## 2026-10-13: Live on Vercel (T-028)

- The app is live at https://track-me-fit-dpvu.vercel.app with the Supabase address and anon key set in Vercel. DK signed in with Google on the live site.
- Fix on the way: the Supabase address was first typed with a digit 1 instead of a lowercase l, so Google sign-in went to an address that does not exist.
- Tests: no code change; whole suite 188 passing.

## 2026-10-13: Ready to go online (T-028, T-040)

- The app can be installed on phones: icon, `manifest.webmanifest`, and a service worker (`public/sw.js`) that caches the page and built files so it opens without a connection. Supabase requests always go to the network. Registered in production builds only.
- `vercel.json`: Vite build, app paths go to the app, built files cached for a year, the service worker never cached.
- `docs/deploy.md`: DK's one-time Vercel and Supabase steps, and how to install on Android and iPhone.
- DK ran the progression migration on the live project (T-039).
- Tests: `src/pwa.test.ts` (6); whole suite 188 passing.

## 2026-10-13: Weekly progression and deloads (T-024)

- After a workout, "How did it feel?" asks per muscle trained: sore going in, how hard, anything hurt. Skippable.
- Plans show "Week 2 of 4" (or "Deload week"). "Review week" shows each muscle's sets now and next week with the training engine's reason, from the last 7 days of answers and the strength trend (best estimated one-rep max per session). Nothing changes until "Apply these changes"; sets are added to the exercise with the fewest and removed from the one with the most, within 1-10 sets per exercise and 10 per muscle per session.
- A deload is suggested after the hard weeks, when the person feels run down, or when half the muscles drop at once. In a deload week the logger shows half the sets at week-1 weights and stops suggesting increases; the new block starts the week after.
- The logger shows each week's effort target (reps short of failure) from the engine.
- New migration `20261013000000_progression.sql` (block start date, `muscle_feedback` with privacy rules). Tests now run every migration in order.
- Tests: `src/training/progression.test.ts` (10), `src/training/Review.test.tsx` (3), `src/db/rls.test.ts` (+2); whole suite 182 passing.

## 2026-10-13: Workout plans and logger (T-023, T-025)

- The app now has two tabs, Food and Training. Training shows today's workouts, "Start a workout" (a plan day or an empty workout) and your plans.
- Plan builder: name, up to 14 days, exercises from a 63-exercise library (search by name, gym slang like "rdl" or "ohp", or muscle), sets and rep range per exercise. Problems are listed in plain words before saving. Deleting a plan hides it so past workouts keep their day.
- Logger: each exercise shows the plan target, what you did last time, and a suggestion for today from the training engine's double progression with its reason (for example "Hit 10 reps on every set, so the weight goes up"). The weight and reps are filled in from the suggestion; each set saves as soon as it is logged, with optional reps in reserve.
- Saved to the workout tables through `src/training/supabaseStore.ts`.
- Tests: `src/training/training.test.ts` (12), `src/training/Workouts.test.tsx` (5); whole suite 167 passing.
- Open: weekly set changes per muscle from feedback and deloads (T-024).

## 2026-10-13: Daily targets (T-020)

- The food log shows what is left for the day (calories, protein, carbs, fat), or "over" in red, under the day totals. With no targets yet it shows "Set your daily targets".
- The targets form takes calories and the three macros, checks the allowed ranges, can fill carbs from the calories left, and notes when the macros add up to more than 5% away from the calories (saving is still allowed).
- New targets start today and earlier days keep theirs; targets set by a coach say so. Saved to `diet_targets` (`src/targets/stores.ts`). Engine suggestions stay optional (T-021).
- Tests: `src/targets/targets.test.ts` (8), `src/targets/TargetsFood.test.tsx` (4); whole suite passing.

## 2026-10-13: Live on Supabase (T-037)

- DK created the Supabase project (Mumbai) and ran the migration. All 13 tables respond, and a test sign-up (`+test` address) created its profile through the signup trigger.
- Email and Google sign-in are switched on; the Site URL is `http://localhost:5173` until the Vercel deploy (T-028).
- The Project URL and anon key go in `.env.local` (never committed). Still to try: DK signs in with Google once in the app.

## 2026-10-12: Food log (T-018)

- After sign-in the app opens on today's food log: Breakfast, Lunch, Snacks and Dinner with calories per meal and day totals for calories, protein, carbs and fat. Arrows move to earlier days (never the future).
- "+ Add food" searches 7,567 foods (2,559 dishes, 1,461 raw foods, 3,547 packaged products) by name, Hinglish or regional alias, or brand; whole-word matches rank first, home dishes before products (`src/food/catalogue.ts`, `src/food/search.ts`).
- Amounts in portions (1 katori, 1 roti, ...) or grams, with a raw / cooked / as-sold hint and a live macro preview. Entries keep a snapshot of name and macros (`src/log/types.ts`); saved to `food_logs` through `src/log/supabaseStore.ts`.
- Tests: `src/log/log.test.ts` (7), `src/log/FoodLog.test.tsx` (7), `src/food/search.test.ts` (7); whole suite passing.
- Open: the food list is a 535 KB (gzip) download on first search (T-038); quick add, barcode and batch cooking are T-018b. Paneer and jaggery dishes still wait on labels (T-031).

## 2026-10-12: Database and sign-in (T-013, T-014)

- `supabase/migrations/20261012000000_init.sql`: profiles (user or coach, onboarding history), coach links, custom foods, food logs, diet targets, weigh-ins, measurements, custom exercises, workout plans, sessions and sets. Row-level security on every table.
- Privacy tests run the real migration in PGlite (Postgres in WebAssembly) with a stand-in auth schema: `src/db/rls.test.ts`, 17 tests, checked by weakening a rule and seeing tests fail.
- Sign-in: `src/auth/` (email + password, Google for regular users, password reset, user or coach on sign-up), behind an `AuthService` interface; `src/auth/SignIn.test.tsx`, 13 tests.
- `docs/supabase-setup.md`: the one-time steps for DK. Open: T-037 go live.

## 2026-10-12: 3,336 dishes, 3,547 products, 1,461 raw foods (T-016, T-033, T-035)

- Second batch of dish files: restaurant 350, South 350, regional non-veg 325, sweets and bakery 348, thalis/diet/vrat/Jain 343, regional veg 245. Duplicates removed across files; duplicate raw mango label merged.
- 3,336 dishes in total; 2,559 compute now, 777 wait on 69 label ingredients (`labels-needed.csv` in project files).
- `data/off/india_products.csv`: 3,547 Indian packaged products from the Open Food Facts India export DK downloaded (25,389 rows; most lacked full nutrition). ODbL, kept separate; `src/food/off.ts` loads it.
- `src/food/indian/raw-foods.ts`: 1,461 USDA foods with Indian names and aliases.
- Tests: whole suite 87 passing.
- Note: during merging, a git stash briefly emptied the in-progress dish files; all files were restored and each writer confirmed nothing was lost. Don't stash while writers are working.

## 2026-10-12: 1,375 Indian dishes (T-016)

- Recipes split into category files (`src/food/indian/recipes/`): North 274, South 290, West/East/Northeast 252, snacks/street food/drinks 261, non-veg and sweets 273, plus the 25 core dishes.
- Recipes can use any USDA food directly as `usda:<fdc_id>`; 37 non-USDA ingredients wait on label values. Duplicate label ingredients merged into `extra-ingredients/shared.ts`.
- 1,115 dishes compute now; 260 wait on labels (paneer 72, jaggery 67, khoya 21, ...).
- Energy check relaxed for vegetables and fruit (USDA carbs include fibre); added a 0-900 kcal per 100 g range check and a 1,000-dish minimum. Whole suite: 79 passing.
- Review sheet for DK: project files `trackmefit-review/indian-dishes-v2.csv`.
- Open: T-031 labels, T-033 packaged products, T-034 recipe review.

## 2026-10-12: USDA values loaded (T-030)

- DK downloaded the USDA SR Legacy zip; `data/usda/sr_legacy_macros.csv` now holds all 7,793 foods (public domain).
- Fixed the atta match. 26 of 28 ingredients come from USDA; paneer and poha wait on label values.
- `src/food/indian/database.ts` builds the database: 22 of 25 dishes computed, 3 pending (paneer bhurji, palak paneer, poha).
- Tests: `src/food/indian/database.test.ts` (6) runs against the real USDA table, including sense checks (rice ~122 kcal/100 g, a roti ~100 kcal). Whole suite: 75 passing.

## 2026-10-12: Own Indian food database, stage 1 (T-016, T-029)

- Method: compute each dish from raw USDA ingredients and our own standard recipes, so the data is ours. See `docs/indian-food-database.md`.
- `src/food/recipe.ts`: recipe calculator (per 100 g of cooked dish) and `rawEquivalent` for batch cooking.
- `src/food/indian/ingredients.ts`: 28 raw ingredients with Hinglish search names. `src/food/indian/recipes.ts`: 25 everyday dishes with katori, roti and plate portions.
- `scripts/usda/extract_macros.py` and `src/food/indian/resolve.ts`: load USDA values from the free bulk files (no API key).
- Tests: 20 new tests; whole suite 69 passing.
- Open: USDA download blocked from Claude's cloud setup (T-030), paneer and poha label values (T-031), cooked weights unverified (T-032).

## 2026-10-12: Food data plan, food model, task tracking, CI (T-007, T-008, T-009)

- Added `docs/food-data.md`: every free food source, its licence and how we use it. USDA is public domain; IFCT and INDB need permission; Open Food Facts is ODbL and kept separate; FatSecret, Edamam and Nutritionix are not free for India.
- Added `src/food/types.ts` (food model, grams and portions, calorie sanity check) and `src/food/usda.ts` (USDA record mapper).
- Tests: `src/food/food.test.ts`, 8 tests. Whole suite: 49 passing.
- Added `tasks/TASKS.md`, this log, `CLAUDE.md` conventions, and a GitHub Actions workflow running type checks and tests.
- Open: USDA API key (DK), IFCT and INDB permissions.

## 2026-10-12: Project setup and engines (T-004, T-005, T-006)

- React + TypeScript + Vite project, named Track Me Fit.
- `src/engine/diet.ts`: starting calorie estimate, trend weight, weekly expenditure update, calorie and macro targets, Indian BMI bands, protein rules.
- `src/engine/training.ts`: volume landmarks, weekly set decisions, fractional volume, per-session cap, effort targets, weight progression, deloads.
- Tests: 41 passing.
