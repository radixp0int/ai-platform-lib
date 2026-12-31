import type { ReactNode } from 'react'

const dot = <span aria-hidden="true"> · </span>

/** The parts that are there, with a dot between each. */
function Parts({ parts }: { parts: ReactNode[] }) {
  const shown = parts.filter((part) => part != null && part !== false && part !== '')
  return shown.map((part, i) => (
    <span key={i}>
      {i > 0 && dot}
      {part}
    </span>
  ))
}

/**
 * The grid's header: what it holds on the left, what can be done with all of it
 * on the right. Two rows of words are shorter than the buttons, so the header
 * is one button tall.
 *
 * Without a title the count leads, for a table under a page heading that
 * already names it. With one, for a table on its own, the count joins the rest
 * on the second row.
 */
export function GridHeader({
  title,
  summary,
  detail,
  updated,
  actions,
}: {
  title?: ReactNode
  summary: ReactNode
  detail?: ReactNode
  updated?: ReactNode
  actions?: ReactNode
}) {
  const lead = 'text-body font-extrabold text-ink-strong tabular-nums'
  const second = title != null ? [summary, detail, updated] : [detail, updated]
  return (
    <div className="flex min-h-11 items-center gap-3">
      <div className="flex min-w-0 grow flex-col">
        {title != null ? (
          <h2 className={lead}>{title}</h2>
        ) : (
          // Kept at its height before there is a count to give.
          <p className={lead}>{summary ?? '\u00a0'}</p>
        )}
        <p className="text-ui-xs text-ink-soft tabular-nums">
          <Parts parts={second} />
        </p>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}
