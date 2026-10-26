// A handle to drag a row up or down a list (spec T-171). Works with a finger,
// a mouse, or the arrow keys. Rows carry data-reorder-row inside an element
// with data-reorder; the handle finds the row under the pointer as it moves.

import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'

const ROW = '[data-reorder-row]'
const LIST = '[data-reorder]'

function rowsOf(list: Element): HTMLElement[] {
  return [...list.querySelectorAll<HTMLElement>(ROW)].filter((r) => r.closest(LIST) === list)
}

/** The row index under a point, or null when it is past every row. */
function rowAt(rows: HTMLElement[], y: number): number | null {
  if (!rows.length) return null
  const first = rows[0].getBoundingClientRect()
  if (y < first.top) return 0
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i].getBoundingClientRect()
    if (y >= r.top && y < r.bottom) return i
  }
  return rows.length - 1
}

export function DragHandle({ label, index, count, onMove }: { label: string; index: number; count: number; onMove: (from: number, to: number) => void }) {
  if (count < 2) return null

  const keys = (e: KeyboardEvent<HTMLButtonElement>) => {
    const to = e.key === 'ArrowUp' ? index - 1 : e.key === 'ArrowDown' ? index + 1 : null
    if (to === null || to < 0 || to >= count) return
    e.preventDefault()
    onMove(index, to)
  }

  const start = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const list = e.currentTarget.closest(LIST)
    if (!list) return
    e.preventDefault()
    let now = index
    const mark = () => rowsOf(list).forEach((r, i) => r.classList.toggle('dragging', i === now))
    mark()
    const move = (ev: PointerEvent) => {
      const to = rowAt(rowsOf(list), ev.clientY)
      if (to === null || to === now) return
      onMove(now, to)
      now = to
      requestAnimationFrame(mark)
    }
    const end = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      rowsOf(list).forEach((r) => r.classList.remove('dragging'))
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  return (
    <button type="button" className="drag-handle" aria-label={`Move ${label}`} title="Drag to move. Or use the arrow keys." onPointerDown={start} onKeyDown={keys}>
      ⠿
    </button>
  )
}
