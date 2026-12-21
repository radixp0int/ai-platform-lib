import { memo } from 'react'
import { splitSearchParts } from './find-replace/find-replace-model'
import { SearchMark } from './find-replace/search-mark'
import { tokenClass } from './languages'
import type { CodeToken } from './types'

/** Line height in px — `leading-5`. The gutter rows depend on it. */
export const LINE = 20

/**
 * Which token a diagnostic's column points into — or, past the end of the line,
 * the last thing on it. Spaces never take the squiggle. -1 when there is none.
 */
function squiggleIndex(tokens: CodeToken[], column: number): number {
  let pos = 0
  let last = -1
  for (let k = 0; k < tokens.length; k++) {
    pos += tokens[k].text.length
    if (tokens[k].kind === 'space') continue
    last = k
    if (column - 1 < pos) return k
  }
  return last
}

/**
 * One line of the highlight layer.
 *
 * Every prop is a primitive, or an array that stays the same until the line's
 * own text changes (`tokenizeLine` answers an unchanged line with the same
 * array). That is the point of the component: the editor redraws on every caret
 * move and every key, and without this each of those drew every line. With it,
 * a caret move draws the two lines whose highlight changed, and a key draws the
 * line it was typed in.
 */
export const CodeLine = memo(function CodeLine({
  text,
  tokens,
  tabSize,
  wordWrap,
  guides,
  active,
  errorColumn,
  query,
  currentColumn,
}: {
  text: string
  tokens: CodeToken[]
  tabSize: number
  wordWrap: boolean
  /** Indent guides, one hairline per indent step. */
  guides: boolean
  /** The caret is on this line. */
  active: boolean
  /** Set on the line a diagnostic points at: the 1-based column it points to. */
  errorColumn?: number
  query: string
  /** Set on the line holding the current find match: its 0-based column. */
  currentColumn?: number
}) {
  const depth = guides ? Math.floor(text.match(/^ */)![0].length / tabSize) : 0
  const squiggle = errorColumn === undefined ? -1 : squiggleIndex(tokens, errorColumn)

  return (
    <div
      style={{
        minHeight: LINE,
        height: wordWrap ? undefined : LINE,
        // Indent guides: one hairline per indent step, spaced in `ch` so they
        // land on the columns whatever the font.
        backgroundImage: depth
          ? `repeating-linear-gradient(to right, var(--line) 0 1px, transparent 1px ${tabSize}ch)`
          : undefined,
        backgroundSize: depth ? `${depth * tabSize}ch 100%` : undefined,
        backgroundPosition: '1rem 0',
        backgroundRepeat: 'no-repeat',
      }}
      className={errorColumn !== undefined ? 'bg-danger/8' : active ? 'bg-tint/5' : undefined}
    >
      {splitSearchParts(tokens, query).map((part, k) => {
        const match = part.matchStart !== null
        const contents = (
          <span
            className={[
              tokenClass[part.source.kind],
              part.source === tokens[squiggle]
                ? 'underline decoration-danger-fg decoration-wavy underline-offset-4'
                : '',
            ].join(' ')}
          >
            {part.text}
          </span>
        )
        return match ? (
          <SearchMark key={k} current={part.matchStart === currentColumn}>
            {contents}
          </SearchMark>
        ) : (
          <span key={k}>{contents}</span>
        )
      })}
    </div>
  )
})

/** One row of the line-number gutter. */
export const LineNumber = memo(function LineNumber({
  n,
  height,
  error,
  active,
}: {
  n: number
  height: number
  error: boolean
  active: boolean
}) {
  return (
    <div
      style={{ height }}
      className={[
        'flex items-center justify-end gap-1.5 pr-3 pl-3',
        error ? 'text-danger-fg' : active ? 'text-ink-strong' : 'text-ink-soft',
      ].join(' ')}
    >
      <span className={`size-1.5 rounded-full ${error ? 'bg-danger-fg' : 'bg-transparent'}`} />
      {n}
    </div>
  )
})
