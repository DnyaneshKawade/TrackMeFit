# T-242: Ask box

Status: built (part 1: matcher, screen and first cards)
Task: [T-242](../tasks/TASKS.md)

## Problem
DK (24 Dec 2026) wants people to ask any fitness question in everyday English or Hinglish. The answer should be in depth but simple, like teaching a 5th grader, and kind. It must stay free forever, so no chat AI: DK chose "our own library". One question, one answer, and nothing is saved to the person's account. This covers coach plan C7 ("Ask the coach", T-233).

## Acceptance criteria
1. Given an English question, when it is asked, then the right card shows, with the words that matched as the reason.
2. Given the same question in Hinglish ("vajan kaise kam kare"), then the same card shows.
3. Given spelling slips or word endings ("protien", "losing"), then it still matches.
4. Given every card's own ways of asking, then at least 95% find that card.
5. Given a fitness question we have no card for, then it says "We don't have an answer for this yet." and offers close cards. It never shows a wrong answer.
6. Given a question with nothing about fitness, then it says "I only know about fitness, food and health."
7. Given chest pain, fainting or similar words, then it always shows the see-a-doctor card.
8. Given an answer, then up to 3 other questions show, never the same card.
9. Given an empty question, then it asks for a few words.
10. The library has unique ids, real topics, real related ids, sources and at least 6 ways to ask per card.
11. Given a library 20 times today's size, then building the index takes under a second and a search under 20 ms.
12. Missed questions are saved with no name, account or time. Only admins read or clear them.
13. The screen shows the answer, a step to try, how sure the research is and other questions to tap.
14. A missed question is saved once; an off-topic one is not saved.
15. Chest pain shows the doctor answer with a clear note.
16. Ask in the top bar opens the box. Other screens can open it with a question. Back closes it.

## Rules and reasons
- Matching: words are cleaned, Hinglish and hard words become the words cards use, and small words are dropped. Each way of asking is its own short text, ranked with BM25. A card scores its best way of asking, plus a little from its answer.
- An answer needs a score of 1.5 and half the question's words. Below that we say we don't know, since a wrong health answer is worse than none.
- The reason shown: "It matched these words: …".

## Data and privacy
- Cards are code in `src/ask/cards/`, checked by `src/words.test.ts` like every screen.
- `ask_misses` (migration `20270101000000_ask_misses.sql`): question words (4 to 200 letters) and the day. No user id. People can only add; admins with content level read and clear.
- No question history is kept. The privacy policy says so.

## Edge cases
- Offline: cards ship with the app's Ask chunk, so asking works offline. A missed question is not saved offline.
- Very long question: only the first 200 letters are saved.

## Out of scope (next parts)
- The full library: 10,000+ cards in batches, by the plan in `docs/ask-library.md`.
- Moving cards to the database with one meaning-match (gte-small + pgvector) per card, once the library passes about 1,000 cards.
- Admin screen for missed questions.
- Answers that use the person's own numbers (from coach plan C7).

## Tests
| Criterion | Test file |
|---|---|
| 1–11 | `src/engine/ask.test.ts` |
| 12 | `src/db/askMisses.test.ts` |
| 13–16 | `src/ask/askBox.test.tsx` |
