import type { StorageLike } from '../src/lib/settings/safeStorage'

/** A `StorageLike` kept in an object, for a hook that persists a choice. */
export function memoryStorage(
  initial: Record<string, string> = {},
): StorageLike & { data: Record<string, string> } {
  const data = { ...initial }
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value
    },
  }
}
