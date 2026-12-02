import { describe, expect, it } from 'vitest'
import {
  caretToIndex,
  indexToCaret,
  paneText,
  readEdit,
  rowOf,
  snapOffset,
  toCaret,
  toOffset,
  type RowMap,
} from './edit-model'

// Two real lines with a placeholder between them: the side's own text is
// "a\nb", the textarea shows "a\n\nb".
const GAP: RowMap = [0, null, 1]
const GAP_TEXT = 'a\n\nb'

describe('paneText', () => {
  it('puts an empty line where a placeholder is', () => {
    expect(paneText(GAP, ['a', 'b'])).toBe(GAP_TEXT)
    expect(paneText([null, 0], ['x'])).toBe('\nx')
    expect(paneText([], [])).toBe('')
  })
})

describe('rowOf', () => {
  it('finds the row, its start and its end', () => {
    expect(rowOf(GAP_TEXT, 0)).toEqual({ row: 0, start: 0, end: 1 })
    expect(rowOf(GAP_TEXT, 2)).toEqual({ row: 1, start: 2, end: 2 })
    expect(rowOf(GAP_TEXT, 4)).toEqual({ row: 2, start: 3, end: 4 })
  })
})

describe('toCaret', () => {
  it('maps a real row to the side line and column', () => {
    expect(toCaret(GAP, GAP_TEXT, 1)).toEqual({ line: 0, column: 1 })
    expect(toCaret(GAP, GAP_TEXT, 4)).toEqual({ line: 1, column: 1 })
  })

  it('lands a placeholder on the next real line', () => {
    expect(toCaret(GAP, GAP_TEXT, 2)).toEqual({ line: 1, column: 0 })
  })

  it('falls back to the end of the last real line after a trailing placeholder', () => {
    expect(toCaret([0, null], 'a\n', 2)).toEqual({ line: 0, column: 1 })
    expect(toCaret([0, 1, null], 'ab\ncd\n', 6)).toEqual({ line: 1, column: 2 })
  })

  it('is the start of the document when every row is a placeholder', () => {
    expect(toCaret([null], '', 0)).toEqual({ line: 0, column: 0 })
  })
})

describe('toOffset', () => {
  it('maps a side caret to a textarea offset', () => {
    expect(toOffset(GAP, GAP_TEXT, { line: 0, column: 0 })).toBe(0)
    expect(toOffset(GAP, GAP_TEXT, { line: 1, column: 1 })).toBe(4)
  })

  it('stops at the end of the row', () => {
    expect(toOffset(GAP, GAP_TEXT, { line: 0, column: 9 })).toBe(1)
  })

  it('goes to the end of the text for a line the pane does not show', () => {
    expect(toOffset(GAP, GAP_TEXT, { line: 7, column: 0 })).toBe(GAP_TEXT.length)
  })
})

describe('snapOffset', () => {
  it('leaves an offset on a real row where it is', () => {
    expect(snapOffset(GAP, GAP_TEXT, 1, 1, 0)).toBe(1)
  })

  it('steps over a placeholder in the direction of travel', () => {
    expect(snapOffset(GAP, GAP_TEXT, 2, 1, 0)).toBe(3)
    expect(snapOffset(GAP, GAP_TEXT, 2, -1, 0)).toBe(0)
  })

  it('keeps the column where the line is long enough, and clamps it where not', () => {
    expect(snapOffset(GAP, GAP_TEXT, 2, 1, 5)).toBe(4)
    expect(snapOffset(GAP, GAP_TEXT, 2, -1, 5)).toBe(1)
  })

  it('looks the other way when nothing is left in that direction', () => {
    expect(snapOffset([0, null], 'a\n', 2, 1, 0)).toBe(0)
    expect(snapOffset([null, 0], '\na', 0, -1, 1)).toBe(2)
  })

  it('stays put when no row is real', () => {
    expect(snapOffset([null, null], '\n', 0, 1, 0)).toBe(0)
  })
})

describe('caretToIndex and indexToCaret', () => {
  const text = 'ab\ncd'

  it('converts between a caret and an index in the side text', () => {
    expect(caretToIndex(text, { line: 1, column: 1 })).toBe(4)
    expect(indexToCaret(text, 4)).toEqual({ line: 1, column: 1 })
    expect(indexToCaret(text, 0)).toEqual({ line: 0, column: 0 })
  })

  it('clamps a line past the end and a column past the line', () => {
    expect(caretToIndex(text, { line: 9, column: 0 })).toBe(3)
    expect(caretToIndex(text, { line: 0, column: 9 })).toBe(2)
  })
})

describe('readEdit', () => {
  it('turns a placeholder into the line that was typed on it', () => {
    expect(readEdit(GAP, GAP_TEXT, 'a\nx\nb', 3)).toEqual({
      text: 'a\nx\nb',
      caret: { line: 1, column: 1 },
    })
  })

  it('keeps an empty line that is real', () => {
    expect(readEdit([0, 1, 2], 'a\nx\nb', GAP_TEXT, 2)).toEqual({
      text: GAP_TEXT,
      caret: { line: 1, column: 0 },
    })
  })

  it('lets a new line take the place of the placeholder after it', () => {
    // Enter at the end of "a": the new empty line is real, the gap is dropped.
    expect(readEdit(GAP, GAP_TEXT, 'a\n\n\nb', 2)).toEqual({
      text: 'a\n\nb',
      caret: { line: 1, column: 0 },
    })
  })

  it('reads Enter at the start of a line as a new empty line before it', () => {
    expect(readEdit(GAP, GAP_TEXT, 'a\n\n\nb', 4)).toEqual({
      text: 'a\n\nb',
      caret: { line: 2, column: 0 },
    })
  })

  it('removes the lines of a deleted selection', () => {
    expect(readEdit([0, 1, 2], 'a\nb\nc', 'a\nc', 2)).toEqual({
      text: 'a\nc',
      caret: { line: 1, column: 0 },
    })
  })

  it('keeps the empty line a real line was cleared to', () => {
    expect(readEdit([0, 1], 'a\nb', 'a\n', 2)).toEqual({
      text: 'a\n',
      caret: { line: 1, column: 0 },
    })
  })

  it('clears everything when the whole text is deleted', () => {
    expect(readEdit(GAP, GAP_TEXT, '', 0)).toEqual({ text: '', caret: { line: 0, column: 0 } })
  })

  it('drops a placeholder an edit only bordered, and moves the caret to the next real line', () => {
    expect(readEdit(GAP, GAP_TEXT, GAP_TEXT, 2)).toEqual({
      text: 'a\nb',
      caret: { line: 1, column: 0 },
    })
  })

  it('falls back to the end of the previous line, then to the start', () => {
    expect(readEdit([0, null], 'a\n', 'a\n', 2)).toEqual({
      text: 'a',
      caret: { line: 0, column: 1 },
    })
    expect(readEdit([null], '', '', 0)).toEqual({ text: '', caret: { line: 0, column: 0 } })
  })
})
