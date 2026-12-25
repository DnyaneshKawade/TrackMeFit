# T-142: Coach payments by UPI

Status: built (direct UPI). Razorpay with a Track Me Fit share stays possible later.
Task: T-142 (study gap C5, trackmefit-notes/coach-platform-study-dec-2026.md)

## What
- Coach, Clients tab: "Payments" with their UPI ID and fee for 30 days.
- Client, Your coach card: "Pay ₹2,000 by UPI" opens their UPI app (GPay, PhonePe, Paytm) with the coach and amount filled in. Then they tap "I paid".
- Coach, client page: "Payment" shows paid or due, a "Got it" button for each claim, and "Got paid in cash".
- A fee covers 30 days from the day it was paid.

## Why this way
- Money goes straight from client to coach. Track Me Fit never holds it, so no payment licence, fees or keys.
- Store rules: live one-to-one coaching by a person may be paid outside store billing (App Store 3.1.3(d) person-to-person services; Google Play allows payment outside Play for services used outside the app). The app sells nothing itself.
- No new costs, in line with DK's ₹0 plan.

## Why people come back
Trigger: "Due since…" on the coach card. Action: one tap to pay. Reward: "Got it ✓" from the coach. No fake urgency and no shaming: a plain due date only.

## Acceptance criteria
1. The coach saves a UPI ID and fee; only their clients can read it. Test: src/db/coachPayments.test.ts 1.
2. The client says "I paid"; only the coach can confirm it. Test: coachPayments.test.ts 2.
3. The coach records cash; strangers see nothing; an ended link stops new claims. Test: coachPayments.test.ts 3.
4. Builds the UPI link and checks the settings. Test: src/engine/coachPay.test.ts 4.
5. Says when the next fee is due, 30 days after the last one. Test: coachPay.test.ts 5.
6. The coach saves a UPI ID and fee, with checks. Test: src/coach/payments.test.tsx 6.
7. The client pays by UPI and taps "I paid"; the coach taps "Got it". Test: payments.test.tsx 7.
8. The coach records a cash payment. Test: payments.test.tsx 8.
