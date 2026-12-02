import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { StorageLike } from './safeStorage'
import type { FeatureCatalogue } from './types'
import { useFeatureFlags } from './useFeatureFlags'

afterEach(() => localStorage.clear())

type Id = 'thinking' | 'tools' | 'sources'

const catalogue: FeatureCatalogue<Id> = [
  {
    id: 'turn',
    title: 'Turn',
    features: [
      { id: 'thinking', label: 'Reasoning' },
      { id: 'tools', label: 'Tools', defaultOn: false },
    ],
  },
  { id: 'extra', title: 'Extra', features: [{ id: 'sources', label: 'Sources', defaultOn: true }] },
]

const KEY = 'settings:acme:u_42'

describe('useFeatureFlags', () => {
  it('starts every feature at its own default, on unless it says otherwise', () => {
    const { result } = renderHook(() => useFeatureFlags({ catalogue, storageKey: KEY }))
    expect(result.current.flags).toEqual({ thinking: true, tools: false, sources: true })
  })

  it('switches a feature and remembers it', () => {
    const { result } = renderHook(() => useFeatureFlags({ catalogue, storageKey: KEY }))
    act(() => result.current.setFlag('tools', true))
    expect(result.current.flags.tools).toBe(true)
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({
      thinking: true,
      tools: true,
      sources: true,
    })
  })

  it('keeps the same object when a flag is set to the value it has', () => {
    const { result } = renderHook(() => useFeatureFlags({ catalogue, storageKey: KEY }))
    const before = result.current.flags
    act(() => result.current.setFlag('thinking', true))
    expect(result.current.flags).toBe(before)
  })

  it('answers isOn for any id, false for one it has never heard of', () => {
    const { result } = renderHook(() => useFeatureFlags({ catalogue, storageKey: KEY }))
    expect(result.current.isOn('thinking')).toBe(true)
    expect(result.current.isOn('tools')).toBe(false)
    expect(result.current.isOn('nope')).toBe(false)
  })

  it('goes back to the defaults on reset', () => {
    const { result } = renderHook(() => useFeatureFlags({ catalogue, storageKey: KEY }))
    act(() => result.current.setFlag('thinking', false))
    act(() => result.current.setFlag('tools', true))
    act(() => result.current.reset())
    expect(result.current.flags).toEqual({ thinking: true, tools: false, sources: true })
  })

  describe('what was stored', () => {
    it('is applied over the defaults', () => {
      localStorage.setItem(KEY, JSON.stringify({ thinking: false, tools: true }))
      const { result } = renderHook(() => useFeatureFlags({ catalogue, storageKey: KEY }))
      expect(result.current.flags).toEqual({ thinking: false, tools: true, sources: true })
    })

    it('does not bring back a feature the catalogue no longer offers', () => {
      localStorage.setItem(KEY, JSON.stringify({ thinking: false, admin: true }))
      const { result } = renderHook(() => useFeatureFlags({ catalogue, storageKey: KEY }))
      expect(result.current.flags).not.toHaveProperty('admin')
      expect(JSON.parse(localStorage.getItem(KEY)!)).not.toHaveProperty('admin')
    })

    it('ignores a value that is not a boolean', () => {
      localStorage.setItem(KEY, JSON.stringify({ thinking: 'yes', tools: 1, sources: null }))
      const { result } = renderHook(() => useFeatureFlags({ catalogue, storageKey: KEY }))
      expect(result.current.flags).toEqual({ thinking: true, tools: false, sources: true })
    })

    it('falls back to the defaults for a blob that is not JSON', () => {
      localStorage.setItem(KEY, '{nope')
      const { result } = renderHook(() => useFeatureFlags({ catalogue, storageKey: KEY }))
      expect(result.current.flags).toEqual({ thinking: true, tools: false, sources: true })
    })
  })

  describe('where it keeps them', () => {
    it('keeps nothing when the key is null, and still works', () => {
      const { result } = renderHook(() => useFeatureFlags({ catalogue, storageKey: null }))
      act(() => result.current.setFlag('thinking', false))
      expect(result.current.flags.thinking).toBe(false)
      expect(localStorage.length).toBe(0)
    })

    it('uses the storage it is given', () => {
      const data = new Map<string, string>([[KEY, JSON.stringify({ tools: true })]])
      const storage: StorageLike = {
        getItem: (k) => data.get(k) ?? null,
        setItem: (k, v) => void data.set(k, v),
      }
      const { result } = renderHook(() => useFeatureFlags({ catalogue, storageKey: KEY, storage }))
      expect(result.current.flags.tools).toBe(true)
      act(() => result.current.setFlag('sources', false))
      expect(JSON.parse(data.get(KEY)!).sources).toBe(false)
      expect(localStorage.length).toBe(0)
    })
  })

  describe('when what is on offer changes', () => {
    it('adds a feature at its default and drops one that went away, keeping the viewer’s changes', () => {
      const { result, rerender } = renderHook(
        ({ offer }: { offer: FeatureCatalogue<Id> }) =>
          useFeatureFlags({ catalogue: offer, storageKey: KEY }),
        { initialProps: { offer: catalogue.slice(0, 1) } },
      )
      expect(result.current.flags).toEqual({ thinking: true, tools: false })
      act(() => result.current.setFlag('thinking', false))

      rerender({ offer: catalogue })
      expect(result.current.flags).toEqual({ thinking: false, tools: false, sources: true })

      rerender({ offer: [{ id: 'turn', title: 'Turn', features: [catalogue[0].features[0]] }] })
      expect(result.current.flags).toEqual({ thinking: false })
    })

    it('does not start over when the same offer is rebuilt on every render', () => {
      const { result, rerender } = renderHook(() =>
        useFeatureFlags({
          catalogue: catalogue.map((s) => ({ ...s, features: [...s.features] })),
          storageKey: KEY,
        }),
      )
      act(() => result.current.setFlag('thinking', false))
      rerender()
      rerender()
      expect(result.current.flags.thinking).toBe(false)
    })

    it('resets to the new defaults', () => {
      const { result, rerender } = renderHook(
        ({ offer }: { offer: FeatureCatalogue<Id> }) =>
          useFeatureFlags({ catalogue: offer, storageKey: null }),
        { initialProps: { offer: catalogue } },
      )
      rerender({
        offer: [
          { id: 's', title: 'S', features: [{ id: 'thinking', label: 'R', defaultOn: false }] },
        ],
      })
      act(() => result.current.setFlag('thinking', true))
      act(() => result.current.reset())
      expect(result.current.flags).toEqual({ thinking: false })
    })
  })
})
