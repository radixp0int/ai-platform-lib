import { useState } from 'react'
import { citedSources, useCite } from '../../engine/citations'
import { BulbIcon, RefreshIcon, ThumbDownIcon, ThumbUpIcon } from '../../../primitives/icons'
import { IconButton } from '../../../primitives/icon-button'
import { CopyButton } from '../../../primitives/copy-button'
import { CopyMenuButton } from '../../../primitives/copy-menu-button'
import { InlineTip } from '../../../primitives/inline-tip'
import { useDismissableTip } from '../../../hooks/useDismissableTip'
import { wideAnswer, wideBubble } from '../../../lib/columns'
import { useUiSize } from '../../../lib/uiSize'
import { AskedOverStrip } from '../asked-over'
import { AssistantAvatar } from '../assistant-avatar'
import { MessageActions } from '../message-actions'
import { Markdown } from '../markdown'
import { PendingLine } from '../pending-line'
import { FollowupChips } from '../followup-chips'
import { SourceStrip } from '../source-strip'
import { ThinkingBlock } from '../thinking-block'
import { ToolCallChip } from '../tool-call-chip'
import { withCitations, withoutCitations } from './citation-text'
import { TurnTraceFailure, TurnTraceHandle, TurnTracePanel } from '../turn-trace'
import type { MessageFeedback, Source, TurnTrace as Trace } from '../../engine/types'
import type { ChatMessageLabels, ChatMessageProps } from './types'

const answerWidth = `max-w-[68ch] ${wideAnswer}`

const LABELS: ChatMessageLabels = {
  stopped: 'Stopped',
  copyQuestion: 'Copy question',
  copyResponse: 'Copy response',
  copyWithCitations: 'Copy with citations',
  copyWithoutCitations: 'Copy without citations',
  copiedSourcesHeading: 'Sources:',
  regenerate: 'Regenerate response',
  regenerateTip: 'Regenerate',
  goodResponse: 'Good response',
  poorResponse: 'Poor response',
  sourceTip: (id) => (
    <>
      Numbered citations like <b className="font-semibold">[{id}]</b>, and the sources below, open
      the original — click one to see exactly where this answer comes from.
    </>
  ),
}

/** One turn of a transcript: the reader's bubble, or the assistant's answer with its reasoning,
 * tool calls, sources and actions. `Conversation` draws these for you. */
export function ChatMessage({
  className = '',
  message,
  renderAssistantSurface,
  onFollowup,
  onRetry,
  busy,
  onRegenerate,
  onFeedback,
  onVoteChange,
  question,
  showActions = true,
  scopeChips,
  onRestoreScope,
  scopeUnit,
  showSourceTip = false,
  quote,
  chart,
  sourcesLabel,
  thinkingLabels,
  awaiting,
  pendingLabel,
  messageLabels,
  toolLabels,
  traceLabels,
}: ChatMessageProps) {
  const text = { ...LABELS, ...messageLabels }
  const compact = useUiSize() === 'compact'
  const cite = useCite()
  const sourceTip = useDismissableTip('citation-discovery')
  // What sits under the answer lists only what it cites. The reference panel
  // still gets every source, so the reader can see what else was read.
  const cited = citedSources(message.sources)
  // Opening a citation carries the message's highlights so the reference frame
  // can highlight the supporting passages inside the source doc. Also counts
  // as having discovered the feature, so the tip (if showing) won't return.
  const onCite = (id: number) => {
    if (!message.sources) return
    cite(message.sources, id, message.highlights)
    sourceTip.dismiss()
  }

  // A user message is only ever in the transcript because its turn has
  // started — anything still waiting lives in the queue dock, not here.
  if (message.role === 'user') {
    const askedOver = message.askedOver
    return (
      // `group/turn` is what the actions row reveals against: the target is
      // the whole turn, not the button, which would otherwise only appear
      // once the pointer had already found it.
      <div
        data-message-id={message.id}
        className={`group/turn flex flex-col items-end gap-1 animate-fade-up ${className}`}
      >
        {/* Above the bubble, because it qualifies the question rather than
            following from it — and outside it, because nothing gets to
            reflow the sentence the person wrote. */}
        {askedOver && (
          <AskedOverStrip
            scope={askedOver}
            current={scopeChips}
            unit={scopeUnit}
            onRestore={onRestoreScope ? () => onRestoreScope(askedOver) : undefined}
            density={compact ? 'compact' : 'comfortable'}
          />
        )}
        <div
          className={`${
            compact
              ? 'max-w-[85%] rounded-control rounded-br-xs bg-bubble px-3.5 py-2 text-sm leading-relaxed text-on-bubble shadow-md shadow-(color:--shadow-bubble)'
              : `max-w-[78%] rounded-surface rounded-br-sm bg-bubble px-5 py-3 text-body leading-relaxed text-on-bubble shadow-md shadow-(color:--shadow-bubble) ${wideBubble}`
          }`}
        >
          {message.content}
          {message.attachments?.length ? (
            <ul
              aria-label="Attachments"
              className={`flex flex-wrap gap-2 ${message.content ? 'mt-2' : ''}`}
            >
              {message.attachments.map((attachment, index) => (
                <li
                  key={`${attachment.name}-${index}`}
                  className="rounded-control bg-on-bubble/10 px-2 py-1 text-xs"
                >
                  {attachment.name}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {showActions && (
          <MessageActions reveal>
            <CopyButton
              text={message.content}
              label={text.copyQuestion}
              size={compact ? 'sm' : 'md'}
              iconSize={compact ? 13 : 14}
            />
          </MessageActions>
        )}
      </div>
    )
  }

  const surface = message.surfaceReferences?.length ? renderAssistantSurface?.(message) : null
  const hasSurface = surface != null && typeof surface !== 'boolean'
  const hasAnswer = Boolean(message.content) || hasSurface

  // The turn waits until it has something to show.
  const waiting =
    (awaiting ?? !!message.thinkingActive) &&
    !hasAnswer &&
    !message.thinking &&
    !message.tools?.length &&
    !message.error &&
    !message.stopped

  return (
    <div
      data-message-id={message.id}
      className={`flex animate-fade-up ${compact ? 'gap-2.5' : 'gap-3.5'} ${className}`}
    >
      {/* Thinking until the answer arrives, then talking while it streams. */}
      <AssistantAvatar
        size={compact ? 24 : 28}
        state={
          message.thinkingActive || (message.streaming && !hasAnswer)
            ? 'thinking'
            : message.streaming
              ? 'talking'
              : 'idle'
        }
        className="mt-1"
      />
      <div className="min-w-0 flex-1 pt-0.5">
        {waiting && <PendingLine label={pendingLabel} />}

        {message.thinking && (
          <ThinkingBlock
            text={message.thinking}
            active={!!message.thinkingActive}
            durationSec={message.thinkingSec}
            labels={thinkingLabels}
          />
        )}

        {message.tools && message.tools.length > 0 && (
          <div className="mb-3 flex flex-col items-start gap-1.5">
            {message.tools.map((tool) => (
              <ToolCallChip key={tool.toolCallId} tool={tool} labels={toolLabels} />
            ))}
          </div>
        )}

        {message.content && (
          <div
            className={`${answerWidth} text-ink ${compact ? 'text-sm leading-[1.65]' : 'text-body leading-[1.75]'}`}
          >
            <Markdown
              text={message.content}
              streaming={message.streaming}
              sources={message.sources}
              onCite={onCite}
              // Feeds the citation chips' hover previews. Safe to pass here
              // only because `activeRef` stays null: these offsets index the
              // SOURCE documents, not this answer, and rangesForReference
              // returns [] for a null reference, so nothing in the answer is
              // marked. Setting `activeRef` on an answer would mark the answer
              // text at source-document offsets.
              highlights={message.highlights}
              {...quote}
              chart={chart}
            />
          </div>
        )}

        {hasSurface && (
          <div className={message.content ? `${answerWidth} mt-3` : answerWidth}>{surface}</div>
        )}

        {showSourceTip && !message.streaming && !sourceTip.dismissed && cited.length > 0 && (
          <div className="mt-3 max-w-[68ch]">
            <InlineTip icon={<BulbIcon width={16} height={16} />} onDismiss={sourceTip.dismiss}>
              {text.sourceTip(cited[0].id)}
            </InlineTip>
          </div>
        )}

        {message.stopped && (
          <p className={`mt-2 italic text-ink-soft ${compact ? 'text-label' : 'text-xs'}`}>
            {text.stopped}
          </p>
        )}

        {!message.streaming && cited.length > 0 && (
          <SourceStrip sources={cited} onCite={onCite} label={sourcesLabel} />
        )}

        {/* Only a turn that produced no answer lands here — a recoverable
            hiccup is recorded on the trace instead, so a good answer is never
            wrapped in a red box. */}
        {message.error && (
          <TurnTraceFailure
            reason={message.error.message}
            trace={message.trace}
            onRetry={onRetry && (() => onRetry(message.id))}
            busy={busy}
            labels={traceLabels}
          />
        )}

        {/* A failed turn is deliberately excluded: its own block owns the
            recovery action, and a Regenerate button sitting under a Retry makes
            two controls compete for the same job. Recovered turns are unaffected
            — a hiccup no longer sets `error`, so they keep their actions. */}
        {(showActions || message.trace) &&
          !message.streaming &&
          !message.thinkingActive &&
          !message.error &&
          hasAnswer && (
            <ActionRow
              key={message.id}
              content={message.content}
              sources={cited}
              trace={message.trace}
              buttons={showActions}
              // Held with the turn, as Retry is: a regenerate would only queue.
              onRegenerate={onRegenerate && (() => onRegenerate(message.id))}
              regenerateDisabled={busy}
              recordedVote={message.vote}
              onVote={
                onFeedback || onVoteChange
                  ? (vote) => {
                      onVoteChange?.(message.id, vote)
                      onFeedback?.({
                        serverId: message.serverId,
                        vote,
                        question,
                        answer: message.content,
                      })
                    }
                  : undefined
              }
              labels={text}
              traceLabels={traceLabels}
            />
          )}

        {onFollowup && !message.streaming && message.followups && message.followups.length > 0 && (
          <FollowupChips items={message.followups} onSelect={onFollowup} disabled={busy} />
        )}
      </div>
    </div>
  )
}

function ActionRow({
  content,
  sources,
  trace,
  buttons,
  onRegenerate,
  regenerateDisabled,
  recordedVote,
  onVote,
  labels,
  traceLabels,
}: {
  content: string
  sources?: Source[]
  trace?: Trace
  /** Copy, regenerate and the vote. The turn's details show either way. */
  buttons: boolean
  /** Regenerate is drawn only when the host can act on it. */
  onRegenerate?: () => void
  regenerateDisabled?: boolean
  /** The verdict the host has on record, `Message.vote`. */
  recordedVote?: MessageFeedback['vote']
  onVote?: (vote: MessageFeedback['vote']) => void
  labels: ChatMessageLabels
  traceLabels?: ChatMessageProps['traceLabels']
}) {
  const compact = useUiSize() === 'compact'
  // The thumb shows what was pressed at once, without waiting for the host. It
  // starts from the record, and follows the record whenever that changes: a
  // saved chat opens with its thumb down, and a host that cancels its own
  // dialog can lift it. A record that never changes leaves it to the reader.
  const [vote, setVote] = useState<MessageFeedback['vote']>(recordedVote ?? null)
  const [seenRecord, setSeenRecord] = useState(recordedVote)
  if (seenRecord !== recordedVote) {
    setSeenRecord(recordedVote)
    setVote(recordedVote ?? null)
  }
  // Pressing the thumb that is already down takes it back.
  const press = (thumb: 'up' | 'down') => {
    const next = vote === thumb ? null : thumb
    setVote(next)
    onVote?.(next)
  }
  // Held here rather than inside TurnTrace so the handle can sit at the row's
  // right edge while its panel expands full-width underneath.
  const [traceOpen, setTraceOpen] = useState(false)

  const iconSize = compact ? 14 : 15
  const actionSize = compact ? 'sm' : 'md'

  return (
    <div className="mt-3">
      {/* gap-1 rather than gap-0.5: the targets are 36px now, and abutting hit
          areas make a mis-tap land on the neighbouring action. */}
      <div className="flex items-center gap-1">
        {buttons && (
          <>
            {content &&
              (sources?.length ? (
                <CopyMenuButton
                  choices={[
                    {
                      label: labels.copyWithCitations,
                      text: withCitations(content, sources, labels.copiedSourcesHeading),
                    },
                    {
                      label: labels.copyWithoutCitations,
                      text: withoutCitations(content, sources),
                    },
                  ]}
                  label={labels.copyResponse}
                  size={actionSize}
                  iconSize={iconSize}
                  // The row sits just above the composer on the last turn.
                  menuAlign="above"
                />
              ) : (
                <CopyButton
                  text={content}
                  label={labels.copyResponse}
                  size={actionSize}
                  iconSize={iconSize}
                />
              ))}
            {onRegenerate && (
              <IconButton
                shape="rounded"
                size={actionSize}
                onClick={onRegenerate}
                disabled={regenerateDisabled}
                aria-label={labels.regenerate}
                title={labels.regenerateTip}
              >
                <RefreshIcon width={iconSize} height={iconSize} />
              </IconButton>
            )}
            <IconButton
              shape="rounded"
              size={actionSize}
              active={vote === 'up'}
              onClick={() => press('up')}
              aria-label={labels.goodResponse}
              aria-pressed={vote === 'up'}
              title={labels.goodResponse}
            >
              <ThumbUpIcon width={iconSize} height={iconSize} />
            </IconButton>
            <IconButton
              shape="rounded"
              size={actionSize}
              active={vote === 'down'}
              onClick={() => press('down')}
              aria-label={labels.poorResponse}
              aria-pressed={vote === 'down'}
              title={labels.poorResponse}
            >
              <ThumbDownIcon width={iconSize} height={iconSize} />
            </IconButton>
          </>
        )}

        {trace && (
          <div className="ml-auto">
            <TurnTraceHandle
              trace={trace}
              open={traceOpen}
              onToggle={() => setTraceOpen((o) => !o)}
              labels={traceLabels}
            />
          </div>
        )}
      </div>

      {trace && <TurnTracePanel trace={trace} open={traceOpen} labels={traceLabels} />}
    </div>
  )
}
