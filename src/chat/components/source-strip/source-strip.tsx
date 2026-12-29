import { useId, useState } from 'react'
import { DocumentIcon, ExternalLinkIcon } from '../../../primitives/icons'
import { useUiSize } from '../../../lib/uiSize'
import type { SourceStripLabelSize, SourceStripProps } from './types'

// Past this many sources, collapse the strip behind a "+N more" toggle so a
// large corpus doesn't swallow the conversation.
const VISIBLE_LIMIT = 8

const DEFAULT_LABEL = 'Citations:'

// Whole class names, so Tailwind can see them. The line height steps with the
// size, and each size steps down one in the compact density. The library icon
// is two pixels larger than the text beside it.
const LABEL_SIZE: Record<
  SourceStripLabelSize,
  { text: string; textCompact: string; icon: number; iconCompact: number }
> = {
  sm: {
    text: 'text-label leading-4',
    textCompact: 'text-2xs leading-4',
    icon: 13,
    iconCompact: 12,
  },
  md: {
    text: 'text-xs leading-4',
    textCompact: 'text-label leading-4',
    icon: 14,
    iconCompact: 13,
  },
  lg: {
    text: 'text-sm leading-5',
    textCompact: 'text-ui-sm leading-5',
    icon: 16,
    iconCompact: 15,
  },
}

/**
 * Compact row of numbered source pills under an assistant message. The pill
 * opens the reference here; a source with a `url` also gets a small trailing
 * icon button that skips straight to the original document in a new tab — two
 * distinct targets in one control, not one button doing two things.
 *
 * A `label` puts a quiet line above the pills ("Citations:", or whatever
 * `label.text` says), with an `icon` before it if one is asked for. Without a
 * label, or with no label text, there is no label row — the icon is part of
 * it — and the strip is just the pills.
 */
export function SourceStrip({ className = '', sources, onCite, label }: SourceStripProps) {
  const compact = useUiSize() === 'compact'
  const labelId = useId()
  const [showAll, setShowAll] = useState(false)
  const overflow = sources.length - VISIBLE_LIMIT
  const visible = showAll || overflow < 2 ? sources : sources.slice(0, VISIBLE_LIMIT)

  // The label, and its icon, are opt-in: with no `label` there is none, and
  // with no `icon` the text stands alone. Given an object, a `text` left out
  // reads "Citations:" and `null` means none.
  const { text = DEFAULT_LABEL, icon, bold = false, size = 'md' } = label || {}
  const hasLabel = !!label && !!text
  const look = LABEL_SIZE[size]
  const iconSize = compact ? look.iconCompact : look.icon
  // No icon unless asked for: `true` is the library's, scaled with the text;
  // anything else is drawn as given.
  const glyph = icon === true ? <DocumentIcon width={iconSize} height={iconSize} /> : icon

  // The pill's rounded box clips what stands outside its two halves, so their
  // focus outline is drawn inside.
  const pills = (
    <>
      {visible.map((source) => (
        <div
          key={source.id}
          className="flex items-stretch overflow-hidden rounded-control border border-line"
        >
          <button
            type="button"
            onClick={() => onCite(source.id)}
            title={source.title}
            className={`flex items-center gap-1.5 font-medium text-ink-soft transition hover:bg-tint/6 hover:text-ink-strong focus-visible:-outline-offset-2 ${
              compact ? 'px-2 py-1 text-xs' : 'px-2.5 py-1 text-ui-sm'
            }`}
          >
            <span className="grid size-4 shrink-0 place-items-center rounded bg-chip text-2xs font-semibold text-chip-fg">
              {source.id}
            </span>
            <span className="max-w-[18ch] truncate">{source.title}</span>
          </button>
          {source.url && (
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open original document: ${source.title}`}
              title="Open original ↗"
              className="flex shrink-0 items-center border-l border-line px-1.5 text-ink-soft transition hover:bg-tint/8 hover:text-brand-fg focus-visible:-outline-offset-2"
            >
              <ExternalLinkIcon width={12} height={12} />
            </a>
          )}
        </div>
      ))}
      {overflow >= 2 && (
        <button
          type="button"
          onClick={() => setShowAll((s) => !s)}
          className={`rounded-control border border-dashed border-line font-medium text-ink-soft transition hover:bg-tint/6 hover:text-ink-strong ${
            compact ? 'px-2 py-1 text-xs' : 'px-2.5 py-1 text-ui-sm'
          }`}
        >
          {showAll ? 'Show fewer' : `+${overflow} more`}
        </button>
      )}
    </>
  )

  // No label: the row exactly as it was before there was one.
  if (!hasLabel) return <div className={`mt-3 flex flex-wrap gap-1.5 ${className}`}>{pills}</div>

  return (
    // A labelled group, so the label is heard before the sources it names.
    <div className={`mt-3 ${className}`} role="group" aria-labelledby={labelId}>
      <div
        id={labelId}
        className={`mb-1.5 flex items-center gap-1.5 text-ink-soft ${
          bold ? 'font-bold' : 'font-semibold'
        } ${compact ? look.textCompact : look.text}`}
      >
        {glyph && (
          <span aria-hidden className="inline-flex shrink-0">
            {glyph}
          </span>
        )}
        <span className="min-w-0">{text}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">{pills}</div>
    </div>
  )
}
