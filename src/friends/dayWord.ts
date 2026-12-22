import { localDate } from '../log/types'

/** "Today", "Yesterday" or "20 Dec". */
export function dayWord(iso: string, today = localDate()): string {
  if (iso === today) return 'Today'
  const y = new Date(today + 'T00:00:00')
  y.setDate(y.getDate() - 1)
  if (iso === localDate(y)) return 'Yesterday'
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}
