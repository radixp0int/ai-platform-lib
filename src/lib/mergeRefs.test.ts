import { describe, expect, it, vi } from 'vitest'
import { mergeRefs } from './mergeRefs'

describe('mergeRefs', () => {
  it('hands the node to a callback ref and an object ref, and clears both', () => {
    const callback = vi.fn()
    const object = { current: null as HTMLDivElement | null }
    const merged = mergeRefs<HTMLDivElement>(callback, object)
    const node = document.createElement('div')

    merged(node)
    expect(callback).toHaveBeenLastCalledWith(node)
    expect(object.current).toBe(node)

    merged(null)
    expect(callback).toHaveBeenLastCalledWith(null)
    expect(object.current).toBeNull()
  })

  it('skips a ref that was not given', () => {
    const object = { current: null as HTMLDivElement | null }
    const node = document.createElement('div')
    mergeRefs<HTMLDivElement>(undefined, object)(node)
    expect(object.current).toBe(node)
  })
})
