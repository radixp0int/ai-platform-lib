import { CopyIcon, RefreshIcon, ThumbDownIcon, ThumbUpIcon } from '../../../primitives/icons'
import type { AnswerPreviewPart, AnswerPreviewProps } from '../types'
import { DEFAULT_ANSWER_PREVIEW_LABELS } from './labels'

/**
 * A small, static answer that shows or hides its parts as the feature switches
 * beside it change — reasoning, tool calls, citations and the source strip,
 * message actions, turn details and follow-ups. It lets a viewer see what a
 * switch does without closing the dialog.
 *
 * Nothing in it is interactive: it is a picture of an answer, so its buttons
 * are drawn as text and icons rather than controls a keyboard would stop on.
 * The follow-ups hang off the same hairline rail and hollow nodes as the
 * chat's own FollowupChips, drawn here because components do not import from
 * the chat area.
 *
 * Every word is `labels` or `title`, the sample answer included; a field left
 * out keeps the English in `DEFAULT_ANSWER_PREVIEW_LABELS`.
 */
export function AnswerPreview({
  show,
  title = 'Preview',
  labels,
  className = '',
}: AnswerPreviewProps) {
  const on = (part: AnswerPreviewPart) => show[part] !== false
  const t = { ...DEFAULT_ANSWER_PREVIEW_LABELS, ...labels }

  return (
    <aside
      aria-label={title}
      className={`flex flex-col gap-2.5 rounded-surface bg-tint/4 p-3.5 ring-1 ring-line ${className}`}
    >
      <p className="text-label font-bold tracking-[0.12em] text-ink-soft uppercase" aria-hidden>
        {title}
      </p>
      <div className="flex flex-col gap-2 text-ui-compact leading-normal text-ink">
        {on('reasoning') && (
          <span className="inline-flex h-[22px] items-center self-start rounded-[6px] bg-tint/8 px-2 text-label font-semibold text-ink-soft">
            {t.reasoning}
          </span>
        )}
        {on('tools') && (
          <span className="inline-flex h-[22px] items-center gap-1.5 self-start rounded-full px-2 font-mono text-label font-semibold text-ink ring-1 ring-line">
            <span aria-hidden className="size-1.5 rounded-full bg-success-fg" />
            {t.tool}
          </span>
        )}
        <p>
          {t.answerLead}
          {on('citations') && (
            <sup className="ml-0.5 text-2xs font-bold text-accent-fg">{t.marker}</sup>
          )}
          {t.answerRest}
        </p>
        {on('citations') && (
          <div role="group" className="flex flex-wrap gap-1.5" aria-label={t.sourcesName}>
            <span className="inline-flex h-[22px] items-center rounded-[6px] px-2 text-label font-semibold text-ink ring-1 ring-line">
              {t.source}
            </span>
          </div>
        )}
        {on('actions') && (
          <div
            role="group"
            className="flex items-center gap-3 text-label text-ink-soft"
            aria-label={t.actionsName}
          >
            <span className="inline-flex items-center gap-1">
              <CopyIcon width={12} height={12} aria-hidden />
              {t.copy}
            </span>
            <span className="inline-flex items-center gap-1">
              <RefreshIcon width={12} height={12} aria-hidden />
              {t.regenerate}
            </span>
            <ThumbUpIcon width={13} height={13} role="img" aria-label={t.goodAnswer} />
            <ThumbDownIcon width={13} height={13} role="img" aria-label={t.badAnswer} />
          </div>
        )}
        {on('turnDetails') && <span className="text-label text-ink-soft">{t.turnDetails}</span>}
        {on('followups') && t.followups.length > 0 && (
          <ul
            aria-label={t.followupsName}
            className="relative flex flex-col gap-1.5 pl-4 before:absolute before:top-1.5 before:bottom-1.5 before:left-1 before:w-px before:bg-ink-soft/25 before:content-['']"
          >
            {t.followups.map((text) => (
              <li
                key={text}
                className="relative text-xs font-semibold text-accent-fg after:absolute after:top-[5px] after:-left-4 after:size-[9px] after:rounded-full after:border-[1.5px] after:border-ink-soft/30 after:bg-panel-solid after:content-['']"
              >
                {text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  )
}
