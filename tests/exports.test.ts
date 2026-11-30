// @vitest-environment node
//
// An app imports pieces of the library from its three entry points, so every
// module in the four component areas has to be reachable from one of them. A
// module nested inside another is its parent's to publish or keep.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const root = path.resolve(import.meta.dirname, '..', 'src')
const read = (file: string) => readFileSync(path.join(root, file), 'utf8')

const AREAS = {
  primitives: 'index.ts',
  components: 'index.ts',
  'chat/components': 'chat/index.ts',
  'workflows/components': 'workflows/index.ts',
} as const

/** What an entry point re-exports, as paths from `src/`, following one barrel. */
function published(entry: string): string[] {
  const from = path.posix.dirname(entry)
  return [...read(entry).matchAll(/^export\b[^;'"]*?\bfrom\s+'(\.[^']+)'/gm)].flatMap(
    ([, specifier]) => {
      const target = path.posix.join(from, specifier)
      // `workflows/components/index.ts` gathers the canvas kit.
      const barrel = `${target}/index.ts`
      return target.endsWith('components') ? [target, ...published(barrel)] : [target]
    },
  )
}

describe('the package entry points', () => {
  for (const [area, entry] of Object.entries(AREAS)) {
    it(`export every module in src/${area}`, () => {
      const modules = readdirSync(path.join(root, area), { withFileTypes: true })
        .filter((d) => d.isDirectory() && existsSync(path.join(root, area, d.name, 'index.ts')))
        .map((d) => `${area}/${d.name}`)
      expect(modules.length).toBeGreaterThan(10)
      const reached = published(entry)
      expect(modules.filter((m) => !reached.some((r) => r === m || r.startsWith(`${m}/`)))).toEqual(
        [],
      )
    })
  }
})
