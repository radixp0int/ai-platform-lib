// @vitest-environment node
//
// Every form control `Field` can label has to take its id, its invalid mark and
// its description from the field, through `useFieldControl`. A control written
// later that forgets, or one a person adds without registering it, breaks the
// promise that a labelled field needs no wiring. This finds the controls the
// way tests/exports.test.ts finds modules, and holds each to one of two lists:
// wired and checked in field-wiring.test.tsx, or left out with the reason.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const primitives = path.resolve(import.meta.dirname, '..', 'src', 'primitives')

/** Wired to `Field`, and exercised by name in `field-wiring.test.tsx`. */
const WIRED = ['select', 'slider', 'text-input', 'textarea']

/** Draw a form control and are not wired, each with why. */
const LEFT_OUT: Record<string, string> = {
  checkbox: 'carries its own label text beside the box',
  'choice-card': 'carries its own label and description inside the card',
  'date-field': 'draws its own label and error line; it is folded into Field next',
  'radio-group': 'is a group, so it goes in a FieldSet with a FieldLegend',
  'search-field': 'takes a required `label` of its own and sits in toolbars, not forms',
}

const read = (name: string, file: string) => readFileSync(path.join(primitives, name, file), 'utf8')

/** A primitive draws a form control if it renders one of these elements. */
const DRAWS_CONTROL = /<input\b|<textarea\b|role="combobox"/

const controls = readdirSync(primitives, { withFileTypes: true })
  .filter(
    (entry) => entry.isDirectory() && existsSync(path.join(primitives, entry.name, 'index.ts')),
  )
  .map((entry) => entry.name)
  .filter((name) => existsSync(path.join(primitives, name, `${name}.tsx`)))
  .filter((name) => DRAWS_CONTROL.test(read(name, `${name}.tsx`)))

describe('form controls and Field', () => {
  it('finds the controls it knows about', () => {
    expect(controls).toEqual(expect.arrayContaining([...WIRED, ...Object.keys(LEFT_OUT)]))
  })

  it.each(controls)('%s is either wired to Field or left out with a reason', (name) => {
    expect(
      WIRED.includes(name) || name in LEFT_OUT,
      `${name} draws a form control. Call useFieldControl in it and add it to WIRED here and to CONTROLS in field-wiring.test.tsx, or add it to LEFT_OUT with the reason.`,
    ).toBe(true)
  })

  it.each(WIRED)('%s calls useFieldControl', (name) => {
    expect(read(name, `${name}.tsx`)).toContain('useFieldControl(')
  })

  it('does not leave a reason on a control that is wired', () => {
    expect(Object.keys(LEFT_OUT).filter((name) => WIRED.includes(name))).toEqual([])
  })
})
