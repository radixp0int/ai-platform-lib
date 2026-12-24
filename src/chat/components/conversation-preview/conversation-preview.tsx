import { useId, useState } from 'react'
import { Button, ButtonLink } from '../../../primitives/button'
import { ChevronLeftIcon, PinIcon } from '../../../primitives/icons'
import { Pill } from '../../../primitives/pill'
import { SectionLabel } from '../../../primitives/section-label'
import { FollowupChips } from '../followup-chips'
import { Markdown } from '../markdown'
import type { ConversationPreviewLabels, ConversationPreviewProps } from './types'

const LABELS: ConversationPreviewLabels = {
  preview: 'Conversation preview',
  back: 'All chats',
  continue: 'Continue the chat',
  pin: 'Pin',
  unpin: 'Unpin',
  share: 'Share',
  rename: 'Rename',
  delete: 'Delete',
  titleField: 'Chat title',
  save: 'Save',
  cancel: 'Cancel',
  confirm: (title) => `Delete “${title}”? You can undo for a few seconds.`,
  confirmName: 'Confirm delete',
  confirmDelete: 'Delete chat',
  keep: 'Keep it',
  lastAnswer: 'Last answer',
  sources: 'Sources',
  followups: 'Pick up with',
}

/**
 * A past chat beside a list of them: its title and facts, what can be done with
 * it, the last answer, its sources and the questions to carry on with. It holds
 * only the rename field and the delete confirmation; the host owns the rest.
 * Give it the chat's id as its `key`.
 */
export function ConversationPreview({
  className = '',
  title,
  tag,
  facts = [],
  continueHref,
  pinned,
  onTogglePin,
  onRename,
  onDelete,
  onShare,
  actions,
  lastAnswer,
  sources = [],
  followups = [],
  onFollowup,
  onBack,
  labels,
}: ConversationPreviewProps) {
  const text = { ...LABELS, ...labels }
  const field = useId()
  const [renaming, setRenaming] = useState(false)
  const [draft, setDraft] = useState(title)
  const [confirming, setConfirming] = useState(false)

  return (
    <div
      role="region"
      aria-label={text.preview}
      className={`flex min-w-0 animate-fade-up flex-col gap-[18px] px-8 pt-[26px] pb-8 max-[1200px]:px-6 ${className}`}
    >
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-8 items-center gap-1.5 self-start rounded-control pr-2.5 pl-1.5 text-ui-sm font-extrabold text-accent-fg hover:bg-chip"
        >
          <ChevronLeftIcon width={15} height={15} />
          {text.back}
        </button>
      )}
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-xs text-ink-soft">
        {tag && (
          <Pill size="sm" tone="neutral">
            {tag}
          </Pill>
        )}
        {facts.map((fact) => (
          <span key={fact}>{fact}</span>
        ))}
      </div>
      {renaming ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            const next = draft.trim()
            if (!next) return
            onRename(next)
            setRenaming(false)
          }}
        >
          <label className="sr-only" htmlFor={field}>
            {text.titleField}
          </label>
          <input
            id={field}
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            className="h-10 flex-[1_1_320px] rounded-control border border-accent bg-panel-solid px-3 text-section-heading font-extrabold text-ink-strong outline-none focus:ring-2 focus:ring-accent/30"
          />
          <Button type="submit" size="sm" variant="primary">
            {text.save}
          </Button>
          <Button size="sm" onClick={() => setRenaming(false)}>
            {text.cancel}
          </Button>
        </form>
      ) : (
        <h2 className="text-display-xs leading-tight font-extrabold tracking-tight text-ink-strong max-[1000px]:text-section-heading">
          {title}
        </h2>
      )}
      <div className="flex flex-wrap gap-2">
        <ButtonLink variant="primary" size="sm" href={continueHref}>
          {text.continue}
        </ButtonLink>
        <Button
          size="sm"
          aria-pressed={pinned}
          icon={<PinIcon width={15} height={15} />}
          onClick={onTogglePin}
        >
          {pinned ? text.unpin : text.pin}
        </Button>
        {actions}
        {onShare && (
          <Button size="sm" onClick={onShare}>
            {text.share}
          </Button>
        )}
        <Button
          size="sm"
          onClick={() => {
            setDraft(title)
            setConfirming(false)
            setRenaming(true)
          }}
        >
          {text.rename}
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={() => {
            setRenaming(false)
            setConfirming(true)
          }}
        >
          {text.delete}
        </Button>
      </div>
      {confirming && (
        <div
          role="alertdialog"
          aria-label={text.confirmName}
          className="flex animate-fade-up flex-wrap items-center gap-2 bg-danger-fg/5 px-3 py-2.5 shadow-[inset_3px_0_0_var(--danger-fg),0_0_0_1px_color-mix(in_srgb,var(--danger-fg)_20%,transparent)]"
        >
          <p className="flex-[1_1_240px] text-ui-sm text-ink">{text.confirm(title)}</p>
          <Button size="sm" variant="danger-solid" onClick={onDelete}>
            {text.confirmDelete}
          </Button>
          <Button size="sm" onClick={() => setConfirming(false)}>
            {text.keep}
          </Button>
        </div>
      )}
      {lastAnswer && (
        <div className="flex flex-col gap-2">
          <SectionLabel as="p" size="sm">
            {text.lastAnswer}
          </SectionLabel>
          <Markdown text={`> ${lastAnswer}`} quoteRail="subtle" quoteFont="italic" />
        </div>
      )}
      {sources.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionLabel as="p" size="sm">
            {text.sources}
          </SectionLabel>
          <ul className="flex flex-wrap gap-1.5">
            {sources.map((source) => (
              <li key={source}>
                <Pill variant="outline" tone="neutral">
                  {source}
                </Pill>
              </li>
            ))}
          </ul>
        </div>
      )}
      {followups.length > 0 && (
        <div className="flex flex-col gap-2 pl-7">
          <SectionLabel as="p" size="sm" className="-ml-7">
            {text.followups}
          </SectionLabel>
          <FollowupChips items={followups} onSelect={(question) => onFollowup?.(question)} />
        </div>
      )}
    </div>
  )
}
