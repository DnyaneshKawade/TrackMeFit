# T-247: Ask answers in the language of the question

Status: built

## Why
DK (24 Dec): Ask is for Hinglish and English, in a local, friendly tone. No language switch: people choose by how they ask.

## What
- Every card has a Hinglish version: question, answer and step (`src/ask/cards/hi/`).
- `isHinglish(text)` spots common Hinglish words (hai, kya, kitna, chahiye, mera, …).
- A Hinglish question gets the Hinglish card, screen labels, greeting and "For you" lines.
- An English question gets English. There is no switch.
- Hinglish questions are also indexed, so they find their card.
- Tone: warm and simple, with Indian food and daily life examples. Same facts as the English card.

## Acceptance criteria
1. Every card has a Hinglish version, with a step when the English card has one.
2. Hinglish questions are seen as Hinglish; English card questions are not.
3. Each Hinglish question finds its own card.
4. A Hinglish question shows Hinglish answer, greeting, "Aapke liye" and "Aaj ye try karo".
5. An English question still shows English.
6. Personal lines and the greeting come in Hinglish too.

Tests: `src/ask/hinglish.test.tsx` (1-6), `src/ask/askBox.test.tsx` (13).
