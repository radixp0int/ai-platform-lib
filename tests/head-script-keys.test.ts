// @vitest-environment node
//
// brand/head.html applies the saved mode, width and palette before first
// paint, so it cannot import the constants the app uses to save them: it spells
// the keys out. A fork that changes the storage prefix would otherwise get a
// page that saves one key and reads another, and the wrong theme would flash on
// every load. This is the guard.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { CONTENT_WIDTH_KEY } from '../src/lib/settings/content-width'
import { THEME_MODE_KEY } from '../src/primitives/theme-toggle/theme-toggle'
import { PALETTE_KEY } from '../src/recipes/settings/settings-state'

const head = readFileSync(path.resolve(import.meta.dirname, '..', 'brand', 'head.html'), 'utf8')

/** Every key the head script reads from localStorage. */
const readKeys = [...head.matchAll(/localStorage\.getItem\('([^']+)'\)/g)].map(([, key]) => key)

describe('brand/head.html', () => {
  it('reads the keys the app writes: mode, content width and palette', () => {
    expect(readKeys.sort()).toEqual([CONTENT_WIDTH_KEY, PALETTE_KEY, THEME_MODE_KEY].sort())
  })
})
