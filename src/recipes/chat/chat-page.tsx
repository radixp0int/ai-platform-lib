import { useEffect, useMemo, useRef, useState } from 'react'
import { ConversationExport } from '../../chat/components/conversation-export'
import { Toaster } from '../../primitives/toast'
import { Conversation } from '../../chat/components/conversation'
import { BrandingProvider } from '../../chat/engine/branding'
import { createCannedResponder, type Responder } from '../../chat/engine/chatEngine'
import { CitationsProvider } from '../../chat/engine/citations'
import { applyFeatureGate } from '../../chat/engine/featureGate'
import { useChat } from '../../chat/engine/useChat'
import { InSideMenu } from '../../components/side-menu'
import { PageBand } from '../../components/page-header'
import { ContentWidthToggle } from '../../components/settings/content-width-toggle'
import {
  CHAT_SUGGESTIONS,
  CONVERSATIONS,
  dayOf,
  whenLabel,
} from '../../fixtures/platform/conversations'
import { APP_NAME, DEMO_USER_FIRST_NAME } from '../../fixtures/platform/user'
import { wideAsk } from '../../lib/columns'
import { Alert } from '../../primitives/alert'
import { Button } from '../../primitives/button'
import { ComposeIcon } from '../../primitives/icons'
import type { MarkdownQuoteStyle } from '../../chat/components/markdown'
import { useDemoFeatures } from '../settings/settings-state'
import { ResumeList } from '../../chat/components/resume-list'
import {
  SourcePicker,
  emptySourceScope,
  isSourceScopeNarrowed,
  sourceScopeChips,
  sourceScopeFromChips,
  sourceScopePhrase,
} from '../../chat/components/source-picker'
import { ThreadHeader } from '../../chat/components/thread-header'
import { ChatPanel } from './chat-panel'
import { chatSources, documentsIn } from './chat-sources'
import { CHAT_BRANDING, CHAT_TURNS, transcriptOf } from './chat-turns'

const cannedResponder = createCannedResponder(CHAT_TURNS)

/** The quote in an answer: the 2px rail, soft italic, 16px in. */
const QUOTE: MarkdownQuoteStyle = { quoteRail: 'subtle', quoteFont: 'italic', quoteSpacing: 'snug' }

/** The chats the landing page offers to pick back up. */
const PICK_UP = CONVERSATIONS.filter((c) => c.daysAgo <= 1).slice(0, 3)

const noop = () => {}

export type ChatPageProps = {
  /** `/t/<tenant>`, for the page's links. */
  base: string
  /** A past conversation to open, by id. Leave out for a new chat. */
  conversationId?: string
  /** The past conversation is still being fetched: the thread shows placeholders. */
  loading?: boolean
  /** Where answers come from. Must keep its identity between renders. */
  responder?: Responder
  /** Asked for by New chat on a past conversation: go to the empty chat. */
  onNewChat?: () => void
  /** Asked as soon as the page opens — a follow-up picked on the History page. */
  initialQuestion?: string
}

/**
 * The Finals 2.0 chat page. Before the first message, a navy greeting band
 * with the composer lifted over its edge in the middle of the screen, today's
 * suggestions and the chats to pick back up. Once a chat begins, a slim band with its title over the
 * thread, and the composer docked at the bottom under the AI notice.
 *
 * The composer says what the next question reads (`SourcePicker`), and each
 * question records it. The chat's own panel — search, Pinned, Today, Yesterday,
 * Previous 7 days and New chat — goes into the shell's menu with `InSideMenu`.
 */
export function ChatPage({
  base,
  conversationId,
  loading = false,
  responder = cannedResponder,
  onNewChat,
  initialQuestion,
}: ChatPageProps) {
  const demo = useDemoFeatures()
  // What the next question reads. It carries over to a new chat.
  const [scope, setScope] = useState(() => emptySourceScope())
  const narrowed = isSourceScopeNarrowed(scope)
  const inScope = documentsIn(scope)
  const documents = `${inScope.toLocaleString('en-US')} ${inScope === 1 ? 'document' : 'documents'}`
  const chat = useChat(responder, {
    captureScope: () =>
      narrowed
        ? { total: inScope, chips: sourceScopeChips(scope), capturedAt: new Date().toISOString() }
        : undefined,
  })
  const [noticeOpen, setNoticeOpen] = useState(true)
  const past = CONVERSATIONS.find((c) => c.id === conversationId)
  const history = useMemo(() => (past ? transcriptOf(past) : []), [past])
  const shown = useMemo(
    () => applyFeatureGate([...history, ...chat.messages], demo.flags),
    [history, chat.messages, demo.flags],
  )
  const asked = useRef(false)
  const { send } = chat
  useEffect(() => {
    if (!initialQuestion || asked.current) return
    asked.current = true
    send(initialQuestion)
  }, [initialQuestion, send])
  const opening = chat.messages.find((m) => m.role === 'user')
  const firstQuestion = opening?.content
  const readFrom = opening?.askedOver
    ? sourceScopePhrase(sourceScopeFromChips(opening.askedOver.chips))
    : 'all sources'

  const newChat = () => {
    chat.reset()
    setNoticeOpen(true)
    if (past || initialQuestion) onNewChat?.()
  }

  // The room matters while reading a thread, so the width is a button here too.
  const widthButton = (
    <ContentWidthToggle
      variant="inverse"
      value={demo.contentWidth}
      onChange={demo.setContentWidth}
    />
  )

  const title = past?.title ?? firstQuestion
  const meta = past
    ? `${dayOf(past) === 'Today' ? 'Today' : whenLabel(past)}, ${past.time} · Reading from ${past.sources.join(' and ')}`
    : `Just now · Reading from ${readFrom}`

  return (
    <BrandingProvider value={CHAT_BRANDING}>
      <InSideMenu
        action={{
          label: 'New chat',
          icon: <ComposeIcon width={16} height={16} />,
          onSelect: newChat,
        }}
      >
        <ChatPanel
          base={base}
          currentId={past?.id}
          fresh={
            !past && firstQuestion
              ? { title: firstQuestion, sub: chat.busy ? 'Answering…' : 'Just now' }
              : undefined
          }
        />
      </InSideMenu>
      <CitationsProvider value={noop}>
        <div className={`chat-highlight-${demo.highlight} flex h-full min-h-0 flex-col bg-canvas`}>
          {title && (
            <ThreadHeader
              title={title}
              meta={meta}
              actions={
                <>
                  {widthButton}
                  {/* On a phone it keeps to its pen, so the title has room. */}
                  <Button
                    variant="inverse"
                    size="sm"
                    className="max-sm:w-8 max-sm:!px-0"
                    icon={<ComposeIcon width={14} height={14} />}
                    onClick={newChat}
                  >
                    <span className="max-sm:sr-only">New chat</span>
                  </Button>
                  {!loading && (
                    <ConversationExport
                      title={title}
                      conversationId={past?.id}
                      messages={shown}
                      formats={demo.conversationExport.formats}
                      wording={demo.conversationExport.wording}
                      busy={chat.busy}
                      variant="inverse"
                    />
                  )}
                </>
              }
            />
          )}
          <Conversation
            messages={shown}
            onVoteChange={chat.setVote}
            loading={loading}
            busy={chat.busy}
            queue={chat.queue}
            held={chat.held}
            onSubmit={chat.send}
            onStop={chat.stop}
            onSendNow={chat.sendNow}
            onSteer={chat.steer}
            onSendQueuedNow={chat.sendQueuedNow}
            onEditQueued={chat.editQueued}
            onEditingQueued={chat.setEditingQueued}
            onMoveQueued={chat.moveQueued}
            onRemoveQueued={chat.removeQueued}
            onHold={chat.hold}
            onResume={chat.resume}
            onClearQueue={chat.clearQueue}
            onRetry={chat.retry}
            onRegenerate={chat.retry}
            chain={chat.chain}
            features={{
              suggestions: demo.flags.suggestions,
              queue: demo.flags.queue ? demo.queueStyle : false,
              replySendAction: demo.replySendAction,
              disabledReplySendActions: demo.disabledReplySendActions,
            }}
            suggestions={CHAT_SUGGESTIONS.map((text) => ({ text }))}
            conversationMap={demo.flags.map ? demo.mapStyle : false}
            showActions={demo.flags.actions}
            disclaimer={CHAT_BRANDING.disclaimer}
            quote={QUOTE}
            scopeChips={sourceScopeChips(scope)}
            onRestoreScope={(recorded) => setScope(sourceScopeFromChips(recorded.chips))}
            scopeUnit="documents"
            composerTools={
              <SourcePicker
                value={scope}
                onChange={setScope}
                sources={chatSources(scope)}
                count={inScope}
                unit="documents"
              />
            }
            notice={
              noticeOpen ? (
                <Alert
                  variant="bar"
                  tone="warning"
                  title={`${APP_NAME} can make mistakes.`}
                  secondaryAction={{ label: 'How answers are checked', onClick: noop }}
                  onDismiss={() => setNoticeOpen(false)}
                  dismissLabel="Dismiss this notice"
                  layout="inline"
                >
                  Check the sources under each answer before you act on it.
                </Alert>
              ) : undefined
            }
            landing={(composer) => (
              <div className="relative flex flex-1 flex-col">
                {/* It sits on the navy band, so like the band's own buttons
                it stays white in dark mode. */}
                <div className="absolute top-3.5 right-3.5 z-10 flex [--on-brand-solid:#ffffff]">
                  {widthButton}
                </div>
                <PageBand
                  align="center"
                  placement="middle"
                  // A phone has no room for the trail over the greeting, and
                  // the menu already leads Home.
                  className="max-sm:[&_header_nav]:hidden"
                  breadcrumbs={[{ label: 'Overview', href: `${base}/home` }, { label: 'Use' }]}
                  title={`What should we work on, ${DEMO_USER_FIRST_NAME}?`}
                  description={
                    narrowed
                      ? `Your next question reads ${sourceScopePhrase(scope)}: ${documents}.`
                      : 'It reads everything this tenant has connected: 14 sources, 1,171 documents.'
                  }
                >
                  <div className={`mx-auto flex w-full max-w-[760px] flex-1 flex-col ${wideAsk}`}>
                    <div className="flex flex-col gap-7 [@media(max-height:760px)]:gap-4">
                      {/* Lifted over the band, the glass would show the navy
                      through; here it is the solid panel. */}
                      <div className="[&_.ui-glass]:bg-panel-solid">{composer}</div>
                      {demo.flags.suggestions && (
                        <div
                          role="group"
                          aria-label="Suggestions"
                          // On a short phone the first three, which leaves room
                          // for a chat to pick up.
                          className="flex flex-wrap justify-center gap-1.5 max-sm:[@media(max-height:700px)]:[&>*:nth-child(n+4)]:hidden"
                        >
                          {CHAT_SUGGESTIONS.map((text) => (
                            <Button key={text} size="sm" onClick={() => chat.send(text)}>
                              {text}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                    <ResumeList
                      fit
                      items={PICK_UP.map((c) => ({
                        id: c.id,
                        title: c.title,
                        sub: c.note ?? c.area,
                        href: `${base}/chat/c/${c.id}`,
                        when: c.daysAgo === 0 ? c.time : 'Yesterday',
                      }))}
                    />
                  </div>
                </PageBand>
              </div>
            )}
          />
        </div>
      </CitationsProvider>
      <Toaster />
    </BrandingProvider>
  )
}
