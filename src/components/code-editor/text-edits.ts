// The typing rules of the code views, as pure functions over the text.
// `CodeEditor` applies them to its textarea; the diff's edit panes apply them
// to a side's real text, so the gap rows stay empty.
import type { CodeLanguage } from './types'

/** Swap `value.slice(from, to)` for `text`, then select `selection`. */
export type TextEdit = {
  from: number
  to: number
  text: string
  selection: [start: number, end: number]
}

/**
 * Tab and Shift+Tab over every line the selection touches. A selection that
 * ends at the very start of a line does not include that line. Null when there
 * is nothing to change.
 */
export function indentLines(
  value: string,
  start: number,
  end: number,
  tabSize: number,
  outdent: boolean,
): TextEdit | null {
  const from = value.lastIndexOf('\n', start - 1) + 1
  const multiLine = value.slice(start, end).includes('\n')
  const lastChar = end > start && value[end - 1] === '\n' ? end - 1 : end
  const to = value.indexOf('\n', lastChar) === -1 ? value.length : value.indexOf('\n', lastChar)
  const block = value.slice(from, to)
  const leading = new RegExp(`^ {1,${tabSize}}`)
  const firstRemoved = outdent ? (block.match(leading)?.[0].length ?? 0) : 0
  const text = block
    .split('\n')
    .map((line) => (outdent ? line.replace(leading, '') : ' '.repeat(tabSize) + line))
    .join('\n')
  if (text === block) return null
  // Several lines stay selected; on one line the caret keeps its place in it.
  const caret = Math.max(from, start - firstRemoved)
  return { from, to, text, selection: multiLine ? [from, from + text.length] : [caret, caret] }
}

const HTML_OPENER =
  /<(?!\/|!|\?)(?!(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)\b)[a-z][^>]*>\s*$/i

/**
 * What a new line starts with, given the text before the caret on this one: the
 * same indent, one step deeper after an opener. In YAML a `key:` opens a block
 * and a list item continues the list.
 */
export function nextLineIndent(line: string, language: CodeLanguage, tabSize: number): string {
  const unit = ' '.repeat(tabSize)
  const indent = line.match(/^ */)![0]
  if (/[{[]\s*$/.test(line)) return indent + unit
  if (language === 'yaml' && /:\s*$/.test(line)) return indent + unit
  if (language === 'yaml' && /^ *- \S/.test(line)) return `${indent}- `
  if (language === 'html' && HTML_OPENER.test(line)) return indent + unit
  return indent
}
