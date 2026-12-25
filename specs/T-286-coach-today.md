# T-286: Coach Today and the one-tap week review

Status: built
Task: T-286 (DK, 25 Dec 2026: make our coach tools the best choice for coaches; study in trackmefit-notes/coach-platform-study-dec-2026.md, gaps C1 to C3)

## What
- **Coach Today** on the Clients tab: up to 5 clients who need a message now. Each has a kind, ready message for their most urgent flag, the reason, a one-tap Send and "Change first". When all are on track, it offers a well done.
- **Week review** on a client's page: five number tiles (food days, calories, protein, workouts, weight a week). Tiles to look at are amber.
- **Quick replies** in the chat: up to three ready messages that fill the box, so the coach can change them before sending.

## Why
Research on supportive accountability and self-monitoring with feedback: people stick with a plan when someone they trust checks in kindly and often. Coaches on other platforms say typing the same messages takes hours.

## Acceptance criteria
1. Every attention flag has a kind and its own kind message, with the reason. Test: src/engine/coachReplies.test.ts 1.
2. An on-track client gets a well done. Test: coachReplies.test.ts 2.
3. Quick replies: one per kind of flag, at most two, then a thanks. Test: coachReplies.test.ts 3.
4. The week review shows five tiles and marks what to look at. Test: coachReplies.test.ts 4.
5. Coach Today lists who needs a message and sends it in one tap. Test: src/coach/coachToday.test.tsx 5; browser test "Coach Today".
6. A quick reply fills the message box. Test: coachToday.test.tsx 6.
7. Week review tiles have labels a screen reader reads. Test: coachToday.test.tsx 7.
