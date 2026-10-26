// Drag to change the order (spec T-171).
import { describe, expect, it } from 'vitest'
import { inOrder, moveItem } from './reorder'

describe('change the order of a list (T-171)', () => {
  it('1. moving an item changes only its place', () => {
    const list = ['a', 'b', 'c', 'd']
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moveItem(list, 3, 1)).toEqual(['a', 'd', 'b', 'c'])
    expect(moveItem(list, 1, 9)).toEqual(list)
    expect(list).toEqual(['a', 'b', 'c', 'd'])
  })

  it('1. a saved order comes first, and new items go to the end', () => {
    expect(inOrder(['a', 'b', 'c', 'new'], ['c', 'a', 'b', 'gone'])).toEqual(['c', 'a', 'b', 'new'])
    expect(inOrder(['a', 'b'], [])).toEqual(['a', 'b'])
  })
})
