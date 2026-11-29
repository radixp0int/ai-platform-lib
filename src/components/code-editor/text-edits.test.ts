import { describe, expect, it } from 'vitest'
import { indentLines, nextLineIndent, type TextEdit } from './text-edits'

const apply = (value: string, edit: TextEdit) =>
  value.slice(0, edit.from) + edit.text + value.slice(edit.to)

describe('indentLines', () => {
  it('indents every line the selection touches and keeps them selected', () => {
    const value = 'a\nb\nc'
    const edit = indentLines(value, 0, 3, 2, false)!
    expect(apply(value, edit)).toBe('  a\n  b\nc')
    expect(edit.selection).toEqual([0, 7])
  })

  it('leaves out a line the selection only reaches the start of', () => {
    const value = 'a\nb\nc'
    expect(apply(value, indentLines(value, 0, 4, 2, false)!)).toBe('  a\n  b\nc')
  })

  it('outdents by no more than one step and keeps the caret on its text', () => {
    const value = 'x\n    deep'
    const edit = indentLines(value, 8, 8, 2, true)!
    expect(apply(value, edit)).toBe('x\n  deep')
    expect(edit.selection).toEqual([6, 6])
  })

  it('never moves the caret to the line above', () => {
    const value = 'x\n  y'
    expect(indentLines(value, 2, 2, 2, true)!.selection).toEqual([2, 2])
  })

  it('has nothing to do when no line is indented', () => {
    expect(indentLines('a\nb', 0, 3, 2, true)).toBeNull()
  })
})

describe('nextLineIndent', () => {
  it('keeps the indent, one step deeper after an opener', () => {
    expect(nextLineIndent('  "a": 1,', 'json', 2)).toBe('  ')
    expect(nextLineIndent('  "a": [', 'json', 2)).toBe('    ')
    expect(nextLineIndent('plain', 'text', 2)).toBe('')
  })

  it('opens a YAML block and continues a YAML list', () => {
    expect(nextLineIndent('steps:', 'yaml', 2)).toBe('  ')
    expect(nextLineIndent('  - one', 'yaml', 2)).toBe('  - ')
    expect(nextLineIndent('steps:', 'text', 2)).toBe('')
  })

  it('indents after an HTML opening tag but not after a void or closing one', () => {
    expect(nextLineIndent('<ul class="x">', 'html', 2)).toBe('  ')
    expect(nextLineIndent('<br>', 'html', 2)).toBe('')
    expect(nextLineIndent('</ul>', 'html', 2)).toBe('')
  })
})
