# T-292: Shareable result card

Status: built
Task: T-292 (study gap C10, trackmefit-notes/coach-platform-study-dec-2026.md)

## What
- Coach, client page: "Share a result" shows words like "Down 6.2 kg in 10 weeks with my Track Me Fit coach. 30 workouts done." and an "Ask Asha" button.
- Client, Your coach card: "Kiran asks to share your result", with the exact words, "Yes, share it" and "No". It says it is fine to say no.
- After a yes, the coach taps "Share", which opens the phone's share sheet (WhatsApp, Instagram), or copies the words.

## Privacy
- No name, photo or body numbers other than the change. The client sees and approves the exact words.
- An answer is final for that request, and the client can't change the words. The coach can ask again later with new words.
- Shown only when the change is 1 kg or more, from at least 2 weigh-ins.

## Why people come back
Coaches grow by word of mouth. Real results, shared with consent, bring new clients, which brings new users to the app.

## Acceptance criteria
1. Only the coach asks; only the client says yes or no. Test: src/db/resultShares.test.ts 1.
2. An answer is final, and the client can't change the words. Test: resultShares.test.ts 2.
3. Strangers see nothing. Test: resultShares.test.ts 3.
4. Writes the result from the first and latest weigh-in, with no name. Test: src/engine/resultCard.test.ts 4.
5. Shares nothing when the change is too small or there is one weigh-in. Test: resultCard.test.ts 5.
6. The coach asks, the client says yes, then the coach can share. Test: src/coach/resultShare.test.tsx 6.
7. A client can say no, and nothing shows when the change is small. Test: resultShare.test.tsx 7.
