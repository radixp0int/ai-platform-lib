import { useState } from 'react'

/**
 * A value the host may control or leave alone. While `controlled` is
 * `undefined` the component holds its own, starting at `initial`; otherwise the
 * setter changes nothing here, and the caller reports the change to the host.
 */
export function useControllableState<T>(controlled: T | undefined, initial: T | (() => T)) {
  const [own, setOwn] = useState<T>(initial)
  const value = controlled !== undefined ? controlled : own
  const set = (next: T) => {
    if (controlled === undefined) setOwn(next)
  }
  return [value, set] as const
}
