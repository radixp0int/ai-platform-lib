import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTimer } from './useTimer'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useTimer', () => {
  it('runs only the last one started', () => {
    const { result } = renderHook(() => useTimer())
    const first = vi.fn()
    const second = vi.fn()
    result.current.start(first, 100)
    result.current.start(second, 100)
    vi.advanceTimersByTime(100)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
  })

  it('cancels on stop and on unmount, and keeps one identity', () => {
    const { result, rerender, unmount } = renderHook(() => useTimer())
    const timer = result.current
    rerender()
    expect(result.current).toBe(timer)
    const run = vi.fn()
    timer.start(run, 100)
    timer.stop()
    timer.start(run, 100)
    unmount()
    vi.advanceTimersByTime(100)
    expect(run).not.toHaveBeenCalled()
  })
})
