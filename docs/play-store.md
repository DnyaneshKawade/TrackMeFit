# Putting Track Me Fit on the Play Store (T-219, T-224)

The app ships to Android as a Trusted Web Activity (TWA): a small Android shell that opens the web app full screen, with no browser bar.
Every web update reaches phones at once, with no new upload, unless the shell itself changes.

Going live started on 25 Dec 2026: DK chose the website plus the Play Store. Google's 14-day closed test means the earliest public Play listing is about two weeks after the test starts.

## What it costs
- Google Play developer account: $25 once (about ₹2,100).
- Nothing else. PWABuilder, which makes the Android package, is free.

## Steps for DK

### 1. Make a Play Console account
1. Open https://play.google.com/console and sign in with the Google account that should own the app.
2. Pick **Yourself** (personal account), pay the $25, and verify your identity with a PAN or Aadhaar card.
3. New personal accounts must run a **closed test with at least 12 testers for 14 days** before going public.
   Google confirms this rule for personal accounts made after 13 November 2023 ([Play Console Help](https://support.google.com/googleplay/android-developer/answer/14151465)). The 12 testers must stay in for the full 14 days.

### 2. Make the Android package with PWABuilder
1. Open https://www.pwabuilder.com and paste `https://track-me-fit-dpvu.vercel.app` (or the new domain, once bought).
2. Tap **Package for stores**, then **Android**, then **Generate package**.
3. Fill in:
   - **Package ID:** `com.trackmefit.app`. It can never change, so keep this one.
   - **App name:** `Track Me Fit`. **Launcher name:** `Track Me Fit`.
   - **Signing key:** "Create new".
4. Download the zip. It holds:
   - an `.aab` file, to upload to Play,
   - a signing key (`signing.keystore`) and its passwords,
   - `assetlinks.json`.
5. **Keep the signing key and passwords safe**, for example in Google Drive and a password manager.
   Without them, no update to the Android shell can ever be uploaded.

### 3. Send Claude the assetlinks.json
- Paste its contents in the project thread. It only holds a public fingerprint, so it is safe to share.
- Claude adds it at `public/.well-known/assetlinks.json`. This proves the app and the website belong together, so Android hides the browser bar.
- After the first upload, Play Console shows a second fingerprint under **Setup → App signing**. Send that one too, and Claude adds it to the same file.

### 4. Upload to Play Console
1. **Create app**: name `Track Me Fit`, default language English (India), App, Free.
2. **Testing → Closed testing → Create release**, and upload the `.aab`.
3. Add testers by email (at least 12), and send them the join link.
4. Fill in the store listing and forms below.
5. After 14 days of testing, apply for production.

## Store listing text

**App name** (30 characters at most)
Track Me Fit: Diet and Gym

**Short description** (80 characters at most)
Free diet and workout tracker for India. Indian foods, meal plans and gym plans.

**Full description**

Track Me Fit is a free diet and workout app made for India. No ads. No paid plan.

LOG INDIAN FOOD IN SECONDS
• Thousands of Indian dishes and packed foods, in roti and katori sizes.
• Type a meal in one line, like "2 roti, 1 katori dal".
• Your usual meal in one tap, and copy yesterday's meals.
• Scan a packet's barcode.

A MEAL PLAN THAT FITS YOU
• Daily calories and protein that you or your coach set.
• A simple meal plan from foods you like, veg or non-veg.
• Tick off what you ate. One tap logs the whole plan.

GYM PLANS THAT GROW WITH YOU
• Ready-made plans, or build your own.
• 400+ exercises with sets, reps and weight.
• The app tells you when to add weight, and when to take a light week.
• Records and graphs for every lift.

SEE YOUR PROGRESS
• Weight graph with the real trend, not daily ups and downs.
• Progress photos and body measurements.
• Challenges like "Log food 21 days", and badges you keep.

FRIENDS AND COACHES
• Follow friends, see their workouts and cheer them on.
• Join challenges together.
• Work with a coach who can set your targets and plans.

YOUR DATA STAYS YOURS
• Friends see workouts only, never your food, weight or photos.
• Download a report or delete your account any time.

**Category:** Health & Fitness
**Tags:** Fitness, Diet, Calorie counter, Workout tracker
**Contact email:** trackmefit5@gmail.com
**Privacy policy:** https://track-me-fit-dpvu.vercel.app/privacy.html

**Graphics**
- App icon (512 × 512): `public/icon-512.png`.
- Phone screenshots (1080 × 1920): `public/screenshots/today.png`, `workouts.png`, `progress.png`.
- Feature graphic (1024 × 500): `public/store/feature-graphic.png` (T-224b). To remake it, run `node scripts/store/feature-graphic.mjs`.
- Welcome page: `/welcome.html`, a plain page for people without the app (T-224b). Use it as the store listing website.

## Forms in Play Console

**Content rating:** fill in the questionnaire. There is no violence, gambling or adult content. Expect "Everyone" or "3+".

**Target audience:** 18 and over. Under-18s may use it only with a parent's consent (DPDP Act section 9).

**Ads:** No.

**Data safety** (match the privacy policy):
- Collected: email; name; health and fitness (food, weight, body size, workouts); photos (progress photos, optional); app activity.
- Shared with third parties: none. Supabase stores the data for us (a service provider, not sharing).
- Encrypted in transit: yes.
- People can ask for their data to be deleted: yes.
  Account deletion link: https://track-me-fit-dpvu.vercel.app/delete-account.html

**Health apps declaration:** pick "Fitness" and "Nutrition". The app is not a medical device.

## After it is live
- Web changes reach the Android app at once. Only a new icon, name or shell version needs a new `.aab`.
- To make a new `.aab`, run PWABuilder again with the **same package ID and the same signing key**.
