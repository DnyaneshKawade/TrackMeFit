# T-244: Ask at 10,000+ cards, with a split index

Status: built
Task: [T-244](../tasks/TASKS.md)

## Problem
The Ask cards shipped inside the app. At 10,000 cards that is about 2 MB, and every phone would download it. DK asked for the best design for a library that keeps growing, in two languages.

## Design
- **Split index on our own web host.** Each build writes small files under `/ask/`. A search reads `meta.json`, then only the posting files for its own words, then the card files it shows. No server runs a search, so it stays free.
- **Inverted index.** Each word maps to flat triples: doc number, card number, and the doc's length factor. Word rarity comes from `meta.json`. A word's file is picked by an FNV-1a hash, so the app and the build agree.
- **One ranker.** `rank()` in `src/engine/ask.ts` reads a view of the index. The full index in memory and the split files give the same view, so the answers match.
- **Top-K.** Only the best 4 cards are kept, never a full sort.
- **Typo fixer (SymSpell).** Library words are stored under each form with one letter dropped. An unknown word is fixed in a few map reads. Slips of small words such as "chahye" are dropped.
- **Sound-alike Hinglish.** "wazan" and "vajan", "neend" and "nind" fold to one form.
- **Hindi script.** "वजन कैसे कम करें" is read as "vajan kaise kam karen".
- **Language pick.** Short questions such as "protein?" use the language the person used last.
- **Caches.** An LRU cache keeps loaded files while the app is open. The service worker keeps them offline until the next deploy.
- **Packed files.** A posting stores small gaps and a doc length, not big numbers. Card files leave out the ways of asking and carry their related questions, so an answer needs one round of card files.
- **Starter pack.** After sign-in, the most used index files load first, then about 130 of the first cards written. Most questions then answer with no wait. It is skipped when the phone asks to save data.
- **Weekly tip.** It reads a small `tips.json` of at most 520 cards, not the whole library.

## Acceptance criteria
1. The split index gives the same answer as the full library for every way of asking.
2. A question loads only the index files for its words and the card files it shows.
3. Asking again reads the files from the cache, not the host.
4. The typo fixer finds the word meant, and drops slips of small words.
5. Hinglish spellings that sound alike meet, and Hindi script reads as Hinglish.
6. A short question in either language gives no language of its own.
7. When the files cannot load, the search fails so the box can say why.
8. The app no longer carries the cards, and every split file stays small.
9. The cache keeps the newest files and drops the oldest.
10. A library 20 times bigger still splits into small files.
11. With no internet on first use, the box says so and saves nothing.
12. A short question keeps the language the person used last.

## Data and privacy
- No tables. Files are public card text, the same as the app shipped before.
- Questions never leave the phone. Only file names are fetched.

## Edge cases
- Offline on first use: a clear message, and no missed question saved.
- A new deploy: `meta.json` names a new folder, and the service worker drops old files.

## Out of scope
- Search by meaning with embeddings. The word index and fixes cover it for now.
- Type-ahead suggestions. They need a question list on the phone, which is large at 10,000 cards.

## Tests
| Criterion | Test file |
|---|---|
| 1-12 | `src/ask/askPack.test.tsx` |
