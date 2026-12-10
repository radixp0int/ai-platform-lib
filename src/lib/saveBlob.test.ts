import { afterEach, describe, expect, it, vi } from 'vitest'
import { fileName, saveBlob } from './saveBlob'

describe('fileName', () => {
  it('makes a title a lower-case, hyphened name', () => {
    expect(fileName('Errors by day (Nov 9–24)')).toBe('errors-by-day-nov-9-24')
  })

  it('does not split a word at its apostrophe', () => {
    expect(fileName('Why answers weren’t helpful')).toBe('why-answers-werent-helpful')
    expect(fileName("Tenant's 'best' answers")).toBe('tenants-best-answers')
  })

  it('keeps letters from other scripts and accents', () => {
    expect(fileName('Réponses par jour')).toBe('réponses-par-jour')
    expect(fileName('每日问题')).toBe('每日问题')
  })

  it('cuts a long title at a word, never at a hyphen', () => {
    const name = fileName('word '.repeat(30))
    expect(name.length).toBeLessThanOrEqual(60)
    expect(name.endsWith('-')).toBe(false)
  })

  it('falls back when nothing is left', () => {
    expect(fileName('???')).toBe('download')
    expect(fileName('', 'chart')).toBe('chart')
  })
})

describe('saveBlob', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('clicks a link to the file named, then lets the file go', () => {
    vi.useFakeTimers()
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    saveBlob('errors.png', new Blob(['x'], { type: 'image/png' }))
    const link = click.mock.contexts[0] as HTMLAnchorElement
    expect(link.download).toBe('errors.png')
    expect(link.href).toBe('blob:x')
    // The link is not left in the page, and the file is let go a moment later.
    expect(document.querySelector('a[download]')).toBeNull()
    expect(URL.revokeObjectURL).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1000)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:x')
  })
})
