import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAfterDelay } from './useAfterDelay'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useAfterDelay', () => {
  it('is false until the delay has passed, then true', () => {
    const { result } = renderHook(() => useAfterDelay(200))
    expect(result.current).toBe(false)
    act(() => vi.advanceTimersByTime(199))
    expect(result.current).toBe(false)
    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBe(true)
  })

  it('is true from the first render with no delay', () => {
    expect(renderHook(() => useAfterDelay(0)).result.current).toBe(true)
    expect(renderHook(() => useAfterDelay(-5)).result.current).toBe(true)
  })

  it('never turns on if it unmounts first', () => {
    const { unmount } = renderHook(() => useAfterDelay(200))
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
