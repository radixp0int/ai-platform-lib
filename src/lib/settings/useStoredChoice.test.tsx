import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { StorageLike } from './safeStorage'
import { useStoredChoice } from './useStoredChoice'

afterEach(() => localStorage.clear())

const palettes = [{ id: 'default' }, { id: 'ember' }, { id: 'slate' }]

describe('useStoredChoice', () => {
  it('starts at the fallback, and changes and remembers a choice', () => {
    const { result } = renderHook(() =>
      useStoredChoice({ options: palettes, fallback: 'default', storageKey: 'palette' }),
    )
    expect(result.current[0]).toBe('default')
    act(() => result.current[1]('ember'))
    expect(result.current[0]).toBe('ember')
    expect(localStorage.getItem('palette')).toBe('ember')
  })

  it('starts from what was stored when it is still on offer', () => {
    localStorage.setItem('palette', 'slate')
    const { result } = renderHook(() =>
      useStoredChoice({ options: palettes, fallback: 'default', storageKey: 'palette' }),
    )
    expect(result.current[0]).toBe('slate')
  })

  it('falls back from a stored value that is not on offer', () => {
    localStorage.setItem('palette', 'retired')
    const { result } = renderHook(() =>
      useStoredChoice({ options: palettes, fallback: 'default', storageKey: 'palette' }),
    )
    expect(result.current[0]).toBe('default')
  })

  it('keeps the choice for the session only when the key is null', () => {
    const { result } = renderHook(() =>
      useStoredChoice({ options: palettes, fallback: 'default', storageKey: null }),
    )
    act(() => result.current[1]('ember'))
    expect(result.current[0]).toBe('ember')
    expect(localStorage.length).toBe(0)
  })

  it('uses the storage it is given', () => {
    const data = new Map<string, string>([['palette', 'slate']])
    const storage: StorageLike = {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
    }
    const { result } = renderHook(() =>
      useStoredChoice({ options: palettes, fallback: 'default', storageKey: 'palette', storage }),
    )
    expect(result.current[0]).toBe('slate')
    act(() => result.current[1]('ember'))
    expect(data.get('palette')).toBe('ember')
  })

  it('falls back when the choice is withdrawn from the offer, and keeps it when it is not', () => {
    const { result, rerender } = renderHook(
      ({ options }) => useStoredChoice({ options, fallback: 'default', storageKey: 'palette' }),
      { initialProps: { options: palettes } },
    )
    act(() => result.current[1]('ember'))

    rerender({ options: [{ id: 'default' }, { id: 'ember' }] })
    expect(result.current[0]).toBe('ember')

    rerender({ options: [{ id: 'default' }, { id: 'slate' }] })
    expect(result.current[0]).toBe('default')
    expect(localStorage.getItem('palette')).toBe('default')
  })

  it('does not start over when the same offer is rebuilt on every render', () => {
    const { result, rerender } = renderHook(() =>
      useStoredChoice({
        options: palettes.map((p) => ({ ...p })),
        fallback: 'default',
        storageKey: 'palette',
      }),
    )
    act(() => result.current[1]('slate'))
    rerender()
    expect(result.current[0]).toBe('slate')
  })
})
