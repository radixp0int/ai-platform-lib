import { readFileSync } from 'node:fs'
import path from 'node:path'

// What the built Storybook holds, read from its index: the browser tests and
// the accessibility report take their lists from it, so a new story or page is
// covered the moment it is added.

export type Entry = {
  id: string
  title: string
  name: string
  type: 'story' | 'docs'
  importPath: string
}

export function builtEntries(type: Entry['type']): Entry[] {
  const index = JSON.parse(readFileSync(path.resolve('storybook-static/index.json'), 'utf8')) as {
    entries: Record<string, Entry>
  }
  return Object.values(index.entries).filter((entry) => entry.type === type)
}
