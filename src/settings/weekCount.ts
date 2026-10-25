// Show or hide the week count on the Food tab (spec T-141). Kept on this
// phone only, like the look.

export type WeekCountChoice = 'show' | 'hide'

const KEY = 'tmf-week-count'

export function readWeekCount(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): WeekCountChoice {
  try {
    return storage?.getItem(KEY) === 'hide' ? 'hide' : 'show'
  } catch {
    return 'show'
  }
}

export function saveWeekCount(choice: WeekCountChoice, storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined = globalThis.localStorage) {
  try {
    if (choice === 'show') storage?.removeItem(KEY)
    else storage?.setItem(KEY, choice)
  } catch {
    // Private mode: the choice lasts until the app closes.
  }
}
