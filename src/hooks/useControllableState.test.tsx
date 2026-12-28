import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useControllableState } from './useControllableState'

describe('useControllableState', () => {
  it('holds its own value while uncontrolled', () => {
    const { result } = renderHook(() => useControllableState<string>(undefined, 'a'))
    act(() => result.current[1]('b'))
    expect(result.current[0]).toBe('b')
  })

  it('shows the controlled value, null included, whatever is set', () => {
    const { result } = renderHook(() => useControllableState<string | null>(null, 'a'))
    act(() => result.current[1]('b'))
    expect(result.current[0]).toBeNull()
  })
})
