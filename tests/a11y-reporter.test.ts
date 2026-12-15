import { describe, expect, it } from 'vitest'
import { summarize, type Scan } from './a11y-reporter'

const contrast = (elements: number) => ({
  rule: 'color-contrast',
  help: 'Elements must meet contrast',
  elements,
})

const scan = (mode: Scan['mode'], name: string, violations: Scan['violations'] = []): Scan => ({
  mode,
  id: `button--${name.toLowerCase()}`,
  title: 'Primitives/Button',
  name,
  violations,
})

describe('the accessibility report', () => {
  const report = summarize(
    [
      scan('light', 'Ghost', [contrast(2)]),
      scan('light', 'Solid'),
      scan('dark', 'Ghost', [contrast(1), { rule: 'label', help: 'Name <input>', elements: 1 }]),
      scan('dark', 'Solid'),
    ],
    [],
  )

  it('counts the stories with nothing found, by mode', () => {
    expect(report).toContain('| Light | 2 | 1 |')
    expect(report).toContain('| Dark | 2 | 1 |')
  })

  it('counts stories and elements by rule, and keeps a rule’s words from reading as markup', () => {
    expect(report).toContain(
      '| `color-contrast`: Elements must meet contrast | 1 story, 2 elements | 1 story, 1 element |',
    )
    expect(report).toContain('| `label`: Name &lt;input> | 0 | 1 story, 1 element |')
  })

  it('lists each story once, with its modes and rules', () => {
    expect(report).toContain('- Primitives/Button › Ghost (light, dark): color-contrast, label')
    expect(report).not.toContain('› Solid')
  })

  it('has a column only for the mode that ran, and names what could not be checked', () => {
    const one = summarize([scan('dark', 'Solid')], ['dark: Primitives/Tabs › One: timed out'])
    expect(one).not.toContain('Light')
    expect(one).not.toContain('| Rule')
    expect(one).toContain('**Not checked (1):**')
    expect(one).toContain('- dark: Primitives/Tabs › One: timed out')
  })
})
