// Changing the order of a list by dragging (spec T-171). Pure, no I/O.

/** The list with the item at `from` moved to `to`; out-of-range moves change nothing. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return [...list]
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

/** Saved ids first, in their saved order, then any new ones in their own order. */
export function inOrder(ids: readonly string[], order: readonly string[]): string[] {
  const at = new Map(order.map((id, i) => [id, i]))
  const known = ids.filter((id) => at.has(id)).sort((a, b) => at.get(a)! - at.get(b)!)
  return [...known, ...ids.filter((id) => !at.has(id))]
}
