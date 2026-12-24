import { useState } from 'react'
import { ResizableColumn } from '../../../../components/resizable-column'
import { SideTabPanel, SideTabRail, type SideTab } from '../../../../components/side-tabs'
import { IconButton } from '../../../../primitives/icon-button'
import {
  CollapseDiagonalIcon,
  ComposeIcon,
  ExpandDiagonalIcon,
  MinusIcon,
  XIcon,
} from '../../../../primitives/icons'
import { AssistantAvatar } from '../../assistant-avatar'
import { ScrollToBottomButton } from '../../../../primitives/scroll-to-bottom-button'
import { useBranding } from '../../../engine/branding'
import type {
  AskedOverChip,
  AskedOverScope,
  Highlight,
  Message,
  MessageFeedback,
  SidePanel,
  Source,
  ScopeUnit,
} from '../../../engine/types'
import { ChatMessage, type ChatMessageProps } from '../../chat-message'
import { citedSources } from '../../../engine/citations'
import { questionBefore } from '../../../engine/thread'
import { QueuedComposer, useFollowedThread, type QueueControls } from '../../queued-composer'
import { ReferencePanel } from '../../reference-panel'
import type { WidgetWording } from '../chat-widget'

/** Host-provided profile shown in the header and greeting. */
export type WidgetProfile = { name: string; loginId?: string }

type WidgetPanelProps = QueueControls &
  WidgetWording & {
    /** The transcript to draw. */
    messages: Message[]
    /** Draws your own surfaces in answers that reference one. */
    renderAssistantSurface?: ChatMessageProps['renderAssistantSurface']
    /** Whether the panel is in its wide layout. */
    expanded: boolean
    /** The open reference frame's sources and the one shown, or `null`. */
    citation: { sources: Source[]; activeId: number; highlights?: Highlight[] } | null
    /** Suggested prompts shown on the empty greeting screen. */
    starters: string[]
    /** Host-provided user profile (name / login). */
    profile: WidgetProfile
    /** Filters in force now — a question recorded under different ones says so. */
    scopeChips?: AskedOverChip[]
    /** Puts back the filters a question was asked over. */
    onRestoreScope?: (scope: AskedOverScope) => void
    /** What a recorded scope's count is of. */
    scopeUnit?: ScopeUnit
    /** Host-injected side-rail tabs and their panels. */
    sidePanels: SidePanel[]
    /** Passed to the reference frame. */
    filterMinSources?: number | null
    /** Shows another source in the reference frame. */
    onSelectCitation: (id: number) => void
    /** Closes the reference frame. */
    onCloseCitation: () => void
    /** Asks a failed turn again, by the answer's id. */
    onRetry: (id: number) => void
    /** Draws regenerate under each finished answer. */
    onRegenerate?: (id: number) => void
    /** Called when a thumb is pressed or taken back. */
    onFeedback?: (feedback: MessageFeedback) => void
    /** Records a changed vote on the local message. */
    onVoteChange?: ChatMessageProps['onVoteChange']
    /** Starts a new chat. */
    onReset: () => void
    /** Switches between the narrow and wide panel. */
    onToggleExpand: () => void
    /** Hides the panel and keeps the conversation. */
    onMinimize: () => void
    /** Hides the panel and ends the conversation. */
    onClose: () => void
  }

/** The inside of the widget: header, message list (or greeting), composer,
 *  and — when a citation is open — the reference frame (side-by-side split
 *  in the expanded layout, slide-over on the mobile full-screen sheet).
 *  Brand-agnostic: suggestions, starters, profile, and side panels are injected. */
export function WidgetPanel({
  messages,
  renderAssistantSurface,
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
  expanded,
  citation,
  starters,
  profile,
  sidePanels,
  filterMinSources,
  scopeChips,
  onRestoreScope,
  scopeUnit,
  onSelectCitation,
  onCloseCitation,
  onRetry,
  onRegenerate,
  onFeedback,
  onVoteChange,
  onReset,
  onToggleExpand,
  onMinimize,
  onClose,
  ...given
}: WidgetPanelProps) {
  const { appName, disclaimer } = useBranding()
  const { containerRef, contentRef, atBottom, scrollToBottom, controls } = useFollowedThread(given)
  const { busy, onSubmit: submit } = controls
  const inChat = messages.length > 0
  // Only the newest turn offers follow-ups, so branches don't stack up the thread.
  const lastId = messages[messages.length - 1]?.id
  // The discoverability tip belongs on the first answer that actually has
  // something to click — not every cited message, or it'd pile up.
  const firstCitedId = messages.find((m) => citedSources(m.sources).length > 0)?.id

  // Side rail: openTab drives visibility; lastTab keeps the panel's title and
  // content stable while the close animation plays.
  const hasRail = sidePanels.length > 0
  const [openTab, setOpenTab] = useState<string | null>(null)
  const [lastTab, setLastTab] = useState<string>(sidePanels[0]?.id ?? '')
  const selectTab = (id: string | null) => {
    setOpenTab(id)
    if (id) setLastTab(id)
  }
  const shownTab = openTab ?? lastTab
  const shownPanel = sidePanels.find((p) => p.id === shownTab)

  const sideTabs: SideTab[] = sidePanels.map((p) => ({
    id: p.id,
    label: p.label,
    icon: p.icon,
    badge: p.badge,
  }))

  const { name, loginId } = profile
  const firstName = name.split(' ')[0]

  return (
    <>
      <header className="flex items-center gap-2.5 border-b border-line px-4 py-3">
        <AssistantAvatar size={24} state={busy ? 'talking' : 'idle'} />
        <div className="flex min-w-0 flex-col">
          <span className="text-sm leading-tight font-semibold text-ink-strong">{appName}</span>
          {name && (
            <span className="truncate text-label leading-tight text-ink-soft">
              {name}
              {loginId ? ` · ${loginId}` : ''}
            </span>
          )}
        </div>
        <div className="ml-auto flex items-center gap-0.5">
          {inChat && (
            <IconButton onClick={onReset} aria-label="New chat" title="New chat">
              <ComposeIcon width={16} height={16} />
            </IconButton>
          )}
          {/* The mobile sheet is already full-screen; expand only matters on desktop. */}
          <IconButton
            onClick={onToggleExpand}
            aria-pressed={expanded}
            className="max-sm:hidden"
            aria-label={expanded ? 'Shrink panel' : 'Expand panel'}
            title={expanded ? 'Shrink' : 'Expand'}
          >
            {expanded ? (
              <CollapseDiagonalIcon width={16} height={16} />
            ) : (
              <ExpandDiagonalIcon width={16} height={16} />
            )}
          </IconButton>
          <IconButton onClick={onMinimize} aria-label="Minimize chat" title="Minimize">
            <MinusIcon width={16} height={16} />
          </IconButton>
          <IconButton
            onClick={onClose}
            aria-label="Close chat and end conversation"
            title="End chat"
          >
            <XIcon width={16} height={16} />
          </IconButton>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {hasRail && <SideTabRail tabs={sideTabs} activeId={openTab} onSelect={selectTab} />}

        <div className="relative flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1">
            <div ref={containerRef} className="h-full overflow-y-auto px-4 py-4">
              <div ref={contentRef}>
                {inChat ? (
                  <div className="flex flex-col gap-5">
                    {messages.map((m, i) => (
                      <ChatMessage
                        key={m.id}
                        message={m}
                        renderAssistantSurface={renderAssistantSurface}
                        quote={quote}
                        chart={chart}
                        sourcesLabel={sourcesLabel}
                        thinkingLabels={thinkingLabels}
                        pendingLabel={pendingLabel}
                        messageLabels={messageLabels}
                        toolLabels={toolLabels}
                        traceLabels={traceLabels}
                        question={questionBefore(messages, i)?.content}
                        onFeedback={onFeedback}
                        onVoteChange={onVoteChange}
                        onRetry={onRetry}
                        onRegenerate={onRegenerate}
                        onFollowup={m.id === lastId ? submit : undefined}
                        busy={busy}
                        awaiting={busy && m.id === lastId}
                        scopeChips={scopeChips}
                        onRestoreScope={onRestoreScope}
                        scopeUnit={scopeUnit}
                        showSourceTip={m.id === firstCitedId}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                    <AssistantAvatar size={48} />
                    <p className="mt-3 text-base font-semibold text-ink-strong">
                      {firstName ? `Hi, ${firstName}` : `Hi, I'm ${appName}`}
                    </p>
                    <p className="text-sm text-ink-soft">
                      {firstName ? `I'm ${appName} — how can I help?` : `Ask ${appName} anything.`}
                    </p>
                    {loginId && <p className="text-xs text-ink-soft/70">Signed in as {loginId}</p>}
                    <div className="mt-4 flex flex-col items-stretch gap-2 self-stretch px-2">
                      {starters.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => submit(prompt)}
                          className="ui-glass rounded-control px-4 py-2 text-xs font-semibold text-ink transition hover:border-accent/50 hover:text-ink-strong"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {inChat && (
              <ScrollToBottomButton
                visible={!atBottom}
                onClick={() => scrollToBottom({ smooth: true })}
              />
            )}
          </div>

          <div className="px-3 pb-2">
            <QueuedComposer
              {...controls}
              typeaheadStorageKey="composer-typeahead:widget"
              labels={composerLabels}
              suggestionsLabels={suggestionsLabels}
            />
            <p className="mt-1.5 text-center text-2xs text-ink-soft/70">{disclaimer}</p>
          </div>

          {/* Side-tab panel — slides over the chat column, next to the rail. */}
          {hasRail && (
            <div
              className={`absolute inset-0 z-10 flex flex-col bg-panel-solid transition-[opacity,translate] duration-300 ease-out ${
                openTab
                  ? 'translate-x-0 opacity-100'
                  : 'pointer-events-none -translate-x-2 opacity-0'
              }`}
              inert={!openTab}
            >
              {shownPanel && (
                <SideTabPanel
                  title={shownPanel.title}
                  onClose={() => selectTab(null)}
                  fill={shownPanel.fill}
                >
                  {typeof shownPanel.content === 'function'
                    ? shownPanel.content({ close: () => selectTab(null) })
                    : shownPanel.content}
                </SideTabPanel>
              )}
            </div>
          )}
        </div>

        {/* Reference frame — side-by-side split in the wide expanded layout. */}
        {citation && (
          <ResizableColumn
            initial={360}
            aria-label="Resize reference panel"
            className="hidden flex-col border-l border-line sm:flex"
          >
            <ReferencePanel
              sources={citation.sources}
              activeId={citation.activeId}
              highlights={citation.highlights}
              onSelect={onSelectCitation}
              onClose={onCloseCitation}
              filterMinSources={filterMinSources}
            />
          </ResizableColumn>
        )}

        {/* Mobile: the panel is full-screen, so the frame slides over the chat. */}
        <div
          className={`absolute inset-0 z-10 flex flex-col bg-panel-solid transition-transform duration-300 ease-out sm:hidden ${
            citation ? 'translate-x-0' : 'pointer-events-none translate-x-full'
          }`}
          inert={!citation}
        >
          {citation && (
            <ReferencePanel
              sources={citation.sources}
              activeId={citation.activeId}
              highlights={citation.highlights}
              onSelect={onSelectCitation}
              onClose={onCloseCitation}
              backLabel="Back to chat"
              filterMinSources={filterMinSources}
            />
          )}
        </div>
      </div>
    </>
  )
}
