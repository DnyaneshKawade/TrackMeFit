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

## Store listing text (T-266)

The text lives in `build/storeListing.ts`, in English (`LISTING_EN`) and Hindi (`LISTING_HI`).
`build/storeListing.test.ts` checks Play's limits (name 30, short 80, full 4,000 characters), Play's name rules and that the numbers match the app.
A copy ready to paste is in the project files: `trackmefit-notes/play-listing.md`.

- **Main store listing** (English (India)): paste `LISTING_EN`.
- **Translations → Add → Hindi (hi-IN)**: paste `LISTING_HI`. Use the same pictures.
- Play does not allow price or ranking words like "free", "best" or "#1" in the app name, or in the icon and pictures. So "No ads." stays in the full description only. The listing makes no promise about price, since gym plans may be paid later.

**Category:** Health & Fitness
**Tags:** Fitness, Diet, Calorie counter, Workout tracker
**Contact email:** trackmefit5@gmail.com
**Privacy policy:** https://track-me-fit-dpvu.vercel.app/privacy.html

**Graphics**
- App icon (512 × 512): `public/icon-512.png`.
- Phone screenshots (1080 × 1920), in this order: `public/screenshots/today.png`, `add-food.png`, `workouts.png`, `workout.png`, `progress.png`, `ask.png`. To remake them, see the top of `scripts/store/screenshots.mjs`.
- Feature graphic (1024 × 500): `public/store/feature-graphic.png` (T-224b). To remake it, run `node scripts/store/feature-graphic.mjs`.
- Welcome page: `/welcome.html`, a plain page for people without the app (T-224b). Use it as the store listing website.

## Forms in Play Console

**Content rating:** fill in the questionnaire. There is no violence, gambling or adult content. Expect "Everyone" or "3+".

**Target audience:** 18 and over. Under-18s may use it only with a parent's consent (DPDP Act section 9).

**Ads:** No.

**Data safety** (match the privacy policy):
- Collected: email; name; health and fitness (food, weight, body size, workouts); photos (progress photos, optional); app activity; financial info → other (only for coaches and their clients: the coach's UPI ID and fee records, optional).
- Shared with third parties: none. Supabase stores the data for us (a service provider, not sharing).
- Encrypted in transit: yes.
- People can ask for their data to be deleted: yes.
  Account deletion link: https://track-me-fit-dpvu.vercel.app/delete-account.html

**Health apps declaration:** pick "Fitness" and "Nutrition". The app is not a medical device.

**Payments policy:** clients pay coaches straight from their own UPI app. The money goes person to person, outside Track Me Fit, and we take no share.
So Google Play billing is not needed. If we ever take a share of coach fees, check Play's payments policy again first.

## After it is live
- Web changes reach the Android app at once. Only a new icon, name or shell version needs a new `.aab`.
- To make a new `.aab`, run PWABuilder again with the **same package ID and the same signing key**.
