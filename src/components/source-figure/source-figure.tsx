import { useRef, useState, type ReactNode } from 'react'
import { useUiSize } from '../../lib/uiSize'
import { withDefaults } from '../../lib/withDefaults'
import { CopyButton } from '../../primitives/copy-button'
import { DownloadButton } from '../../primitives/download-button'
import type { SourceFigureProps } from './types'
import { useScrollRegion } from '../../hooks/useScrollRegion'

/** The figure's surface, solid: the frame's tint is see-through, and a picture of it must not be. */
function figureSurface(drawing: HTMLElement): string | undefined {
  const figure = drawing.closest('figure') ?? drawing
  return getComputedStyle(figure).getPropertyValue('--code-block-solid').trim() || undefined
}

/**
 * A figure drawn from source an answer sent — a Mermaid diagram, a chart —
 * with its source one click away. Every state shares one box, so switching
 * between them never changes the figure's outline:
 *
 * - `pending`: a fixed-size placeholder. A figure drawn as it arrives changes
 *   height with every line, pushing the text below it down and making the
 *   transcript's scroll chase it — exactly the motion that is hard on
 *   vestibular and attention sensitivities. This box holds one size until the
 *   finished figure replaces it, once.
 * - `drawn`: the figure, with a button for each view, one for the source, and
 *   a copy button. With `download`, a button beside it saves the drawing as a
 *   PNG.
 * - `failed`: one plain sentence, then the source, so the reader still gets
 *   what was sent.
 */
export function SourceFigure({
  className = '',
  label,
  source,
  status,
  children,
  note,
  backdrop,
  views = [],
  download,
  onDownload,
  onDownloadError,
  downloadScale,
  downloadBackground,
  downloadExclude,
  labels: overrides,
}: SourceFigureProps) {
  const labels = withDefaults(
    {
      drawing: 'Drawing…',
      drawn: 'Figure',
      showDrawn: 'Show figure',
      source: 'Source',
      showSource: 'Show source',
      copy: 'Copy source',
      copied: 'Copied',
      download: 'Download as PNG',
      downloaded: 'Downloaded',
      downloadFailed: 'Couldn’t save the image',
    },
    overrides,
  )
  const compact = useUiSize() === 'compact'
  const [shown, setShown] = useState<string | null>(null)
  // The drawing, as the PNG is taken of it: not the frame, and not the source or a view.
  const drawing = useRef<HTMLDivElement>(null)

  if (status === 'pending') {
    return (
      <Frame className={className} label={label} busy>
        <div className="relative h-48 overflow-hidden">
          {backdrop}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="ui-shimmer-text text-sm font-medium">{labels.drawing}</span>
          </div>
        </div>
      </Frame>
    )
  }

  const copy = (
    <CopyButton
      text={source}
      label={labels.copy}
      copiedLabel={labels.copied}
      size="sm"
      iconSize={14}
    />
  )
  const code = <Source code={source} compact={compact} label={label} />

  if (status === 'failed') {
    return (
      <Frame className={className} label={label} actions={copy}>
        {note && <p className="border-b border-line px-3.5 py-2 text-xs text-ink-soft">{note}</p>}
        {code}
      </Frame>
    )
  }

  const all = [
    ...views,
    { id: 'source', label: labels.source, showLabel: labels.showSource, render: () => code },
  ]
  const current = all.find((v) => v.id === shown)

  return (
    <Frame
      className={className}
      label={label}
      actions={
        <>
          {all.map((view) => {
            const showing = view === current
            return (
              <button
                key={view.id}
                type="button"
                onClick={() => setShown(showing ? null : view.id)}
                aria-label={showing ? labels.showDrawn : view.showLabel}
                className="rounded-control px-2 py-1 text-label font-semibold tracking-wide text-ink-soft uppercase transition hover:bg-tint/8 hover:text-ink-strong"
              >
                {showing ? labels.drawn : view.label}
              </button>
            )
          })}
          {typeof download === 'string' && (
            <DownloadButton
              target={drawing}
              name={download}
              background={downloadBackground ?? figureSurface}
              scale={downloadScale}
              exclude={downloadExclude}
              onDownload={onDownload}
              onDownloadError={onDownloadError}
              label={labels.download}
              doneLabel={labels.downloaded}
              failedLabel={labels.downloadFailed}
              // Only the drawing can be saved: not while the table or the source is showing.
              disabled={!!current}
            />
          )}
          {copy}
        </>
      }
    >
      {current ? (
        current.render()
      ) : (
        // Opacity only, nothing that moves; the global reduced-motion rule
        // makes even that instant.
        <div ref={drawing} className="transition-opacity duration-500 starting:opacity-0">
          {children}
        </div>
      )}
    </Frame>
  )
}

/** The figure, on a code block's tint. Charts in it paint their gaps and rings in that tint. */
function Frame({
  className,
  label,
  actions,
  busy,
  children,
}: {
  className: string
  label: string
  actions?: ReactNode
  busy?: boolean
  children: ReactNode
}) {
  return (
    <figure
      aria-busy={busy || undefined}
      className={`@container my-3 overflow-hidden rounded-surface border border-line bg-code-block [--chart-surface:var(--code-block-solid)] ${className}`}
    >
      <figcaption className="flex h-9 items-center gap-1 border-b border-line pr-1 pl-3.5 text-label font-semibold tracking-wide text-ink-soft uppercase">
        <span className="flex-1 truncate">{label}</span>
        {actions}
      </figcaption>
      {children}
    </figure>
  )
}

function Source({ code, compact, label }: { code: string; compact: boolean; label: string }) {
  const region = useScrollRegion({ 'aria-label': label })
  return (
    <pre
      {...region}
      className={`overflow-x-auto p-3.5 focus-visible:-outline-offset-2 font-mono leading-relaxed text-ink-strong ${compact ? 'text-xs' : 'text-ui-sm'}`}
    >
      <code>{code}</code>
    </pre>
  )
}
