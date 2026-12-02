// Runs before every unit test file (vitest.config.ts).
import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Testing Library unmounts between tests on its own only when the runner's
// globals are on. They are off here — every test imports what it uses — so
// the cleanup is registered by hand.
afterEach(cleanup)

// `findBy…` and `waitFor` give up after a second. That is plenty on a laptop
// and not on a busy CI runner, where a lazily loaded chunk (the date field's
// calendar) took 1.1 s once and failed a run for nothing. A passing test never
// waits this long, so only a test that is going to fail pays for the allowance.
configure({ asyncUtilTimeout: 5000 })

// A test that asks for the `node` environment has no document to fill in.
const inBrowser = typeof window !== 'undefined'

// What jsdom leaves out and components reach for. Inert stand-ins: enough for
// a component to mount, not a simulation. A test that depends on a media query
// or a resize replaces these with `vi.stubGlobal` for its own case.
if (inBrowser && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: () => false,
    }) as MediaQueryList
}

class InertObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}
globalThis.ResizeObserver ??= InertObserver as unknown as typeof ResizeObserver
globalThis.IntersectionObserver ??= InertObserver as unknown as typeof IntersectionObserver
if (inBrowser) Element.prototype.scrollIntoView ??= () => {}
