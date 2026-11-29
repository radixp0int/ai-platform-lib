import { readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from './story'

// The handbook pages are MDX. Without GitHub's extensions a Markdown table in
// one is just a paragraph full of `|`, and nothing throws to say so. Every MDX
// page in the built Storybook is opened and read; a new one is covered the
// moment it is added.

type Entry = { id: string; title: string; type: 'story' | 'docs'; importPath: string }

const index = JSON.parse(readFileSync(path.resolve('storybook-static/index.json'), 'utf8')) as {
  entries: Record<string, Entry>
}
const pages = Object.values(index.entries).filter(
  (entry) => entry.type === 'docs' && entry.importPath.endsWith('.mdx'),
)

/** The row under a table's headings, which only shows when the table did not draw. */
const UNDRAWN_TABLE = /\|\s*:?-{3,}:?\s*\|/

test.describe('every handbook page draws its tables', () => {
  for (const entry of pages) {
    test(entry.title, async ({ story, page }) => {
      await page.goto(`/iframe.html?id=${entry.id}&viewMode=docs`)
      const content = page.locator('.sbdocs-content')
      await expect(content.locator('h1').first()).toBeVisible()
      await expect(content.locator('p', { hasText: UNDRAWN_TABLE })).toHaveCount(0)
      expect(story.errors).toEqual([])
    })
  }
})
