import { Button } from '../../../primitives/button'
import type { StepPreviewProps } from './types'

/** The card a picked step opens over a canvas: what it is, and a way into it. */
export function StepPreview({
  title,
  stage,
  mono = false,
  summary,
  onOpen,
  onClose,
  openLabel = 'Open in details',
  className = '',
}: StepPreviewProps) {
  return (
    <section
      aria-label="Step preview"
      className={`flex flex-col gap-2 rounded-surface border border-line bg-panel-solid p-4 shadow-lg shadow-(color:--shadow-menu) ${className}`}
    >
      {stage && (
        <span className="text-[11px] font-extrabold tracking-[0.06em] text-ink-soft uppercase">
          {stage}
        </span>
      )}
      <h2 className={`m-0 text-[15px] font-bold text-ink-strong ${mono ? 'font-mono' : ''}`}>
        {title}
      </h2>
      {summary && <p className="m-0 text-[13px] text-ink">{summary}</p>}
      <div className="flex gap-2 pt-1">
        <Button variant="primary" size="sm" onClick={onOpen}>
          {openLabel}
        </Button>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
    </section>
  )
}
