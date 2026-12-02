import { afterEach, describe, expect, it, vi } from 'vitest'
import { readJSON, readString, resolveStorage, write, type StorageLike } from './safeStorage'

const broken: StorageLike = {
  getItem: () => {
    throw new Error('denied')
  },
  setItem: () => {
    throw new Error('quota')
  },
}

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('resolveStorage', () => {
  it('prefers the storage it is given', () => {
    const custom: StorageLike = { getItem: () => null, setItem: () => {} }
    expect(resolveStorage(custom)).toBe(custom)
  })

  it('falls back to localStorage', () => {
    expect(resolveStorage()).toBe(window.localStorage)
  })

  it('has no storage where the property itself throws', () => {
    const blocked = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('blocked')
    })
    try {
      expect(resolveStorage()).toBeNull()
    } finally {
      // Put it back now: the clean-up after this test reads localStorage too.
      blocked.mockRestore()
    }
  })

  it('has no storage without a window', () => {
    vi.stubGlobal('window', undefined)
    expect(resolveStorage()).toBeNull()
  })
})

describe('readString', () => {
  it('reads what is stored, and null for anything it cannot', () => {
    localStorage.setItem('k', 'v')
    expect(readString(localStorage, 'k')).toBe('v')
    expect(readString(localStorage, 'missing')).toBeNull()
    expect(readString(null, 'k')).toBeNull()
    expect(readString(localStorage, null)).toBeNull()
    expect(readString(broken, 'k')).toBeNull()
  })
})

describe('readJSON', () => {
  it('parses a stored value', () => {
    localStorage.setItem('k', '{"a":1}')
    expect(readJSON<{ a: number }>(localStorage, 'k')).toEqual({ a: 1 })
  })

  it('gives null for missing, empty, malformed and unreadable values alike', () => {
    localStorage.setItem('empty', '')
    localStorage.setItem('bad', '{nope')
    expect(readJSON(localStorage, 'missing')).toBeNull()
    expect(readJSON(localStorage, 'empty')).toBeNull()
    expect(readJSON(localStorage, 'bad')).toBeNull()
    expect(readJSON(broken, 'k')).toBeNull()
  })
})

describe('write', () => {
  it('stores the value', () => {
    write(localStorage, 'k', 'v')
    expect(localStorage.getItem('k')).toBe('v')
  })

  it('does nothing without a store or a key, and shrugs off a failed write', () => {
    expect(() => write(null, 'k', 'v')).not.toThrow()
    expect(() => write(localStorage, null, 'v')).not.toThrow()
    expect(() => write(broken, 'k', 'v')).not.toThrow()
    expect(localStorage.length).toBe(0)
  })
})
