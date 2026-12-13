import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { memoryStorage } from '../../../tests/memory-storage'
import { useContentWidth } from './content-width'

const KEY = 'width-test'
const attribute = () => document.documentElement.getAttribute('data-content-width')

afterEach(() => {
  document.documentElement.removeAttribute('data-content-width')
})

describe('useContentWidth', () => {
  it('starts at standard, with no attribute', () => {
    const { result } = renderHook(() =>
      useContentWidth({ storageKey: KEY, storage: memoryStorage() }),
    )
    expect(result.current.width).toBe('standard')
    expect(attribute()).toBeNull()
  })

  it('applies a stored wide on <html>', () => {
    const { result } = renderHook(() =>
      useContentWidth({ storageKey: KEY, storage: memoryStorage({ [KEY]: 'wide' }) }),
    )
    expect(result.current.width).toBe('wide')
    expect(attribute()).toBe('wide')
  })

  it('ignores a stored value it does not offer', () => {
    const { result } = renderHook(() =>
      useContentWidth({ storageKey: KEY, storage: memoryStorage({ [KEY]: 'huge' }) }),
    )
    expect(result.current.width).toBe('standard')
  })

  it('stores a change and takes the attribute off again', () => {
    const storage = memoryStorage()
    const { result } = renderHook(() => useContentWidth({ storageKey: KEY, storage }))
    act(() => result.current.setWidth('wide'))
    expect(storage.data[KEY]).toBe('wide')
    expect(attribute()).toBe('wide')
    act(() => result.current.setWidth('standard'))
    expect(storage.data[KEY]).toBe('standard')
    expect(attribute()).toBeNull()
  })

  it('leaves the document alone when the host applies it', () => {
    const { result } = renderHook(() =>
      useContentWidth({ storageKey: null, applyToDocument: false }),
    )
    act(() => result.current.setWidth('wide'))
    expect(result.current.width).toBe('wide')
    expect(attribute()).toBeNull()
  })
})
