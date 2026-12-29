import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { threadColumn, wideAsk } from '../../../lib/columns'
import { focused } from '../../../lib/tabbables'
import { ScrollToBottomButton } from '../../../primitives/scroll-to-bottom-button'
import { mapTurns } from '../../engine/conversation-map'
import { AssistantAvatar } from '../assistant-avatar'
import {
  CornerMap,
  DEFAULT_MAP_LABELS,
  OutlineDock,
  OutlineHandle,
  useConversationMap,
} from '../conversation-map'
import { useGhostPrompt } from '../composer'
import { QueuedComposer, useFollowedThread } from '../queued-composer'
import { SuggestedQuestions } from '../suggestions'
import { ConversationSkeleton } from './conversation-skeleton'
import { MessageList, type MessageListHandle } from './message-list'
import { ReplyAnnouncer } from './reply-announcer'
import type { ConversationProps } from './types'

/** How many of today's suggestions the empty state offers, as rows and as ghost text. */
const EMPTY_SUGGESTIONS = 4

/**
 * The center column: the greeting hero before the first message, the message
 * list after, and the composer — centered at first, then docked to the bottom.
 *
 * Before the first message the assistant types today's suggestions into the
 * empty composer, one at a time, and the matching row below lights up with it.
 *
 * `loading` is for a past conversation on its way: the thread is placeholders
 * and the composer is docked but holds its send, so there is no flash of the
 * greeting before the messages arrive.
 *
 * With `useChat`, spread `chat.conversationProps` and add `suggestions`.
 */
export function Conversation({
  className = '',
  disclaimer,
  greeting,
  composerTools,
  messages,
  renderAssistantSurface,
  loading = false,
  loadingLabel,
  scopeChips,
  onRestoreScope,
  scopeUnit,
  onRetry,
  onRegenerate,
  onFeedback,
  onVoteChange,
  showActions = true,
  landing,
  notice,
  quote,
  chart,
  sourcesLabel,
  thinkingLabels,
  pendingLabel,
  messageLabels,
  toolLabels,
  traceLabels,
  composerLabels,
  suggestionsLabels,
  conversationMap = false,
  mapLabels,
  ...given
}: ConversationProps) {
  // A conversation on its way is a thread already: the greeting is for a new chat.
  const inChat = loading || messages.length > 0
  // The opening page is read from its top; only a thread is followed down.
  const { containerRef, contentRef, atBottom, scrollToBottom, controls } = useFollowedThread(
    given,
    {
      follow: inChat,
    },
  )
  const { busy, suggestions, onSubmit: submit } = controls

  // The first send swaps the opening page, and the composer in it, for the thread
  // and a composer of its own. Focus on anything that goes moves to the new box.
  const leftFocus = useRef(false)
  const dockRef = useRef<HTMLDivElement>(null)
  // A ref's cleanup runs before the node leaves the page, while it still holds focus.
  const openingPage = useCallback((node: HTMLDivElement) => {
    return () => {
      const held = focused(node)
      // A tapped suggestion keeps focus on some phones: no keyboard for that.
      leftFocus.current =
        !!held &&
        node.contains(held) &&
        (held.tagName === 'TEXTAREA' || !window.matchMedia?.('(pointer: coarse)').matches)
    }
  }, [])
  useLayoutEffect(() => {
    if (!inChat || !leftFocus.current) return
    leftFocus.current = false
    dockRef.current?.querySelector('textarea')?.focus({ preventScroll: true })
  }, [inChat])

  // The map: where each question sits in the scroller, and how to move it.
  // Parsing every answer for its shape is only worth it when there is a map.
  const turns = useMemo(
    () => (conversationMap ? mapTurns(messages) : []),
    [conversationMap, messages],
  )
  const listRef = useRef<MessageListHandle>(null)
  const map = useConversationMap(
    containerRef,
    turns,
    inChat && !loading && !!conversationMap,
    listRef,
  )
  const showMap = !!conversationMap && map.worth
  const labels = { ...DEFAULT_MAP_LABELS, ...mapLabels }
  const [cornerPinned, setCornerPinned] = useState(false)
  const [outlineFolded, setOutlineFolded] = useState(false)
  const view = {
    turns,
    geometry: map.geometry,
    current: map.current,
    onJump: map.jump,
    onScrub: map.scrub,
    labels,
  }
  // The empty state's draft, so the ghost prompt steps aside the moment the
  // reader starts writing their own question.
  const [emptyDraft, setEmptyDraft] = useState('')
  const ghostItems = useMemo(
    () => suggestions.slice(0, EMPTY_SUGGESTIONS).map((s) => s.text),
    [suggestions],
  )
  const ghost = useGhostPrompt({ items: ghostItems, enabled: !inChat && emptyDraft === '' })

  const composerProps = {
    ...controls,
    typeaheadStorageKey: 'composer-typeahead:conversation',
    tools: composerTools,
    labels: composerLabels,
    suggestionsLabels,
    disabled: loading,
  }
  const openingComposer = (
    <QueuedComposer
      {...composerProps}
      opening={{
        onDraftChange: setEmptyDraft,
        // Only with something to type: a ghost prompt blanks the placeholder, and
        // with no suggestions it would leave the box with nothing to say.
        ghostPrompt: ghostItems.length > 0 ? ghost : undefined,
        leading: <AssistantAvatar size={28} state={ghost.speaking ? 'talking' : 'idle'} />,
      }}
    />
  )

  return (
    <div className={`flex min-h-0 flex-1 ${className}`}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1">
          <div
            ref={containerRef}
            // A map kept open at the right takes its room from the thread, so the
            // thread slides over rather than sitting under it: room for the 168px
            // map, 20px in from the edge, and a gap.
            className={`h-full overflow-y-auto transition-[padding] duration-200 ${
              showMap && conversationMap === 'corner' && cornerPinned ? 'lg:pr-[200px]' : ''
            }`}
          >
            {!inChat && landing ? (
              // The host lays the empty page out edge to edge; it still sits in
              // the scroller, so a short window can reach all of it. A column, so
              // the host's page can take the full height with `flex-1`.
              <div ref={contentRef} className="flex min-h-full flex-col">
                <div ref={openingPage} className="contents">
                  {landing(openingComposer)}
                </div>
              </div>
            ) : (
              <div
                ref={contentRef}
                className={`${threadColumn} flex flex-col transition-all duration-500 ${
                  inChat ? 'py-6' : 'min-h-full'
                }`}
              >
                {loading ? (
                  <ConversationSkeleton label={loadingLabel} />
                ) : inChat ? (
                  <MessageList
                    messages={messages}
                    scrollRef={containerRef}
                    handleRef={listRef}
                    gap={28}
                    renderAssistantSurface={renderAssistantSurface}
                    onFeedback={onFeedback}
                    onVoteChange={onVoteChange}
                    onRetry={onRetry}
                    onRegenerate={onRegenerate}
                    onFollowup={submit}
                    busy={busy}
                    showActions={showActions}
                    scopeChips={scopeChips}
                    onRestoreScope={onRestoreScope}
                    scopeUnit={scopeUnit}
                    quote={quote}
                    chart={chart}
                    sourcesLabel={sourcesLabel}
                    thinkingLabels={thinkingLabels}
                    pendingLabel={pendingLabel}
                    messageLabels={messageLabels}
                    toolLabels={toolLabels}
                    traceLabels={traceLabels}
                  />
                ) : (
                  /* my-auto centers when there is room, without clipping on short viewports */
                  <div ref={openingPage} className={`mx-auto my-auto w-full py-8 ${wideAsk}`}>
                    {greeting}
                    <div className="mt-8 mb-8 flex flex-col gap-7">
                      {openingComposer}
                      <SuggestedQuestions
                        suggestions={suggestions}
                        onSelect={submit}
                        limit={EMPTY_SUGGESTIONS}
                        activeIndex={ghost.index}
                        labels={suggestionsLabels}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {inChat && (
            <ScrollToBottomButton
              visible={!atBottom}
              onClick={() => scrollToBottom({ smooth: true })}
            />
          )}

          {showMap && conversationMap === 'corner' && (
            <CornerMap
              {...view}
              pinned={cornerPinned}
              onPinnedChange={setCornerPinned}
              className="absolute top-3 right-5 z-10 hidden lg:block"
            />
          )}
          {showMap && conversationMap === 'outline' && outlineFolded && (
            <OutlineHandle
              label={labels.showOutline}
              onClick={() => setOutlineFolded(false)}
              className="absolute top-3 right-5 z-10 hidden lg:grid"
            />
          )}
        </div>

        {/* Here from the start: a live region has to be in the page before its words are. */}
        <ReplyAnnouncer messages={messages} label={messageLabels?.replyAnnouncement} />

        {inChat && (
          <div ref={dockRef} className={`${threadColumn} pb-5 animate-fade-up`}>
            {notice && <div className="mb-2">{notice}</div>}
            <QueuedComposer {...composerProps} />
            {!notice && disclaimer && (
              <p className="mt-2.5 text-center text-xs text-ink-soft/80">{disclaimer}</p>
            )}
          </div>
        )}
      </div>
      {showMap && conversationMap === 'outline' && !outlineFolded && (
        <OutlineDock
          {...view}
          onMinimize={() => setOutlineFolded(true)}
          className="hidden lg:flex"
        />
      )}
    </div>
  )
}
