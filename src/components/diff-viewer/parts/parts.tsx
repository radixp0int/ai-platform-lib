import { tokenClass } from '../../code-editor/languages'
import { splitSearchParts } from '../../code-editor/find-replace/find-replace-model'
import { SIGN, tone } from '../tone'
import type { Side, SideKind } from '../tone'
import { SearchMark } from '../../code-editor/find-replace/search-mark'

/** One line's syntax colours, with diff and find matches layered independently. */
export function Tokens({
  side,
  search,
}: {
  side: Side
  search?: { query: string; activeStart?: number }
}) {
  return splitSearchParts(side.segments, search?.query ?? '').map((part, i) => {
    const matched = part.matchStart !== null
    const current = matched && search?.activeStart === part.matchStart
    const contents = (
      <span
        className={[
          // A syntax colour on the highlight falls under 4.5:1; ink does not.
          part.source.changed
            ? `rounded-mark text-ink-strong ${tone[side.kind].mark}`
            : tokenClass[part.source.kind],
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {part.text}
      </span>
    )
    return matched ? (
      <SearchMark key={i} current={current}>
        {contents}
      </SearchMark>
    ) : (
      <span key={i}>{contents}</span>
    )
  })
}

export function Gutter({
  num,
  kind,
  width = 'w-13',
}: {
  num: number | null
  kind: SideKind
  width?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`${width} shrink-0 pr-2.5 text-right text-xs tabular-nums select-none ${tone[kind].gutter}`}
    >
      {num}
    </span>
  )
}

export function Sign({ kind }: { kind: SideKind }) {
  // Real text rather than aria-hidden, so a screen reader hears "plus" or
  // "minus" before the line — the colour alone would say nothing.
  return (
    <span className={`w-6 shrink-0 text-center select-none ${tone[kind].sign}`}>{SIGN[kind]}</span>
  )
}
