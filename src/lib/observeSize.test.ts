import { afterEach, describe, expect, it, vi } from 'vitest'
import { observeSize } from './observeSize'

afterEach(() => vi.unstubAllGlobals())

describe('observeSize', () => {
  it('measures at once, watches each element given and stops when told', () => {
    const observe = vi.fn()
    const disconnect = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = observe
        disconnect = disconnect
      },
    )
    const measure = vi.fn()
    const box = document.createElement('div')
    const stop = observeSize(measure, box, null)
    expect(measure).toHaveBeenCalledOnce()
    expect(observe.mock.calls).toEqual([[box]])
    stop?.()
    expect(disconnect).toHaveBeenCalledOnce()
  })

  it('still measures once where there is no ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const measure = vi.fn()
    expect(observeSize(measure, document.body)).toBeUndefined()
    expect(measure).toHaveBeenCalledOnce()
  })
})
