// @vitest-environment node
//
// llms.txt is what an agent reads to use the package, so it has to say what the
// source says. It is generated from the exports and their doc comments.
import { describe, expect, it } from 'vitest'
import { llmsTxt } from '../scripts/llms-txt'

describe('llms.txt', () => {
  it('matches the exports and their doc comments', { timeout: 60_000 }, async () => {
    const catalog = llmsTxt()
    // Every line says what it names, so a new export needs a doc comment.
    expect(catalog.split('\n').filter((line) => /^- `[^`]+`$/.test(line))).toEqual([])
    // To rewrite the file: npm run llms
    await expect(catalog).toMatchFileSnapshot('../llms.txt')
  })
})
