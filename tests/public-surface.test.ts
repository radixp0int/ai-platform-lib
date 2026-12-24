// @vitest-environment node
//
// A hook, helper or constant in an entry point is a promise to apps: it cannot
// be renamed or dropped without breaking them. `public-surface.txt` lists the
// ones made, so a new one is added on purpose. What only the library's own
// parts share belongs in a module's index, not in the list an app sees.
import { describe, expect, it } from 'vitest'
import { libraryExports } from './library-exports'

describe('the public surface', () => {
  it('gains no hook, helper or constant by accident', { timeout: 60_000 }, async () => {
    const names = libraryExports()
      .values.filter((v) => !v.component && !v.deprecated)
      .map((v) => `${v.entry.replace(/\/index\.ts$/, '')} ${v.name}`)
      .sort()
    // To change the list: npx vitest run tests/public-surface.test.ts -u
    await expect(`${names.join('\n')}\n`).toMatchFileSnapshot('./public-surface.txt')
  })
})
