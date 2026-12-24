// Opens the Ask box from any screen (spec T-242). The coach's "Why?" card
// can pass a question, so the box opens already answering it.

/** The event the app listens for. */
export const ASK_EVENT = 'tmf-ask'

/** Opens the Ask box, already holding a question. */
export function openAsk(question = '') {
  window.dispatchEvent(new CustomEvent(ASK_EVENT, { detail: question }))
}
