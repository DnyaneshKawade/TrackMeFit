# T-168: Terms of use page

Status: built
Task: [T-168](../tasks/TASKS.md)

## Problem
The app had a privacy policy but no terms of use. People add foods, photos and coach plans. The app stores also ask for terms (T-137). The copyright check (25 Oct 2026) found nothing said who owns what people add.

## Acceptance criteria
1. Given anyone, signed in or not, when they open /terms.html, then they see the terms as a plain page with no scripts.
2. Given the terms, then they say people own what they add, and we only keep it and show it in the app.
3. Given the terms, then they ban copying other people's work, and say how to report a copy.
4. Given the terms, then they cover age (18+, or a parent's yes), "not a doctor", coaches and the law of India.
5. Given the sign-up screen, the Me page or the privacy policy, then each links to the terms.

## Rules and reasons
- Words follow docs/words.md, like the privacy policy.
- The same plain page builder as the privacy policy, so it opens anywhere and is kept offline on its own.
- This is a plain-words draft. A lawyer should read it before the store apps go out.

## Data and privacy
- No database change. Nothing is stored.

## Out of scope
- Asking people to tick "I agree" at sign-up.

## Tests
| Criterion | Test file |
|---|---|
| 1-4 | `build/termsPage.test.ts` |
| 5 | `src/auth/SignIn.test.tsx`, `src/account/Account.test.tsx`, `build/termsPage.test.ts` |
| 1 | `src/pwa.test.ts` (hosting leaves /terms.html alone) |
