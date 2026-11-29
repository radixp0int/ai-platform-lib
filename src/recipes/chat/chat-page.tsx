import { useEffect, useMemo, useRef, useState } from 'react'
import { Conversation } from '../../chat/components/conversation'
import { BrandingProvider } from '../../chat/engine/branding'
import { createCannedResponder, type Responder } from '../../chat/engine/chatEngine'
import { CitationsProvider } from '../../chat/engine/citations'
import { applyFeatureGate } from '../../chat/engine/featureGate'
import { useChat } from '../../chat/engine/useChat'
import { InSideMenu } from '../../components/side-menu'
import { PageBand } from '../../components/page-header'
import {
  CHAT_SUGGESTIONS,
  CONVERSATIONS,
  dayOf,
  whenLabel,
} from '../../fixtures/platform/conversations'
import { DEMO_USER } from '../../fixtures/platform/user'
import { Alert } from '../../primitives/alert'
import { Button } from '../../primitives/button'
import { PlusIcon } from '../../primitives/icons'
import type { MarkdownQuoteStyle } from '../../chat/components/markdown'
import { useDemoFeatures } from '../settings/settings-state'
import { ResumeList } from '../../chat/components/resume-list'
import { ThreadHeader } from '../../chat/components/thread-header'
import { ChatPanel } from './chat-panel'
import { CHAT_BRANDING, CHAT_TURNS, transcriptOf } from './chat-turns'

const cannedResponder = createCannedResponder(CHAT_TURNS)

/** The quote in an answer: the 2px rail, soft italic, 16px in. */
const QUOTE: MarkdownQuoteStyle = { quoteRail: 'subtle', quoteFont: 'italic', quoteSpacing: 'snug' }

/** The chats the landing page offers to pick back up. */
const PICK_UP = CONVERSATIONS.filter((c) => c.daysAgo <= 1).slice(0, 3)

const firstName = DEMO_USER.name.split(' ')[0]

const noop = () => {}

export type ChatPageProps = {
  /** `/t/<tenant>`, for the page's links. */
  base: string
  /** A past conversation to open, by id. Leave out for a new chat. */
  conversationId?: string
  /** Where answers come from. Must keep its identity between renders. */
  responder?: Responder
  /** Asked for by New chat on a past conversation: go to the empty chat. */
  onNewChat?: () => void
  /** Asked as soon as the page opens — a follow-up picked on the History page. */
  initialQuestion?: string
}

/**
 * The Finals 2.0 chat page. Before the first message, a navy greeting band
 * with the composer lifted over its edge, today's suggestions and the chats to
 * pick back up. Once a chat begins, a slim band with its title over the
 * thread, and the composer docked at the bottom under the AI notice.
 *
 * The chat's own panel — search, Pinned, Today, Yesterday, Previous 7 days and
 * New chat — goes into the shell's menu with `InSideMenu`.
 */
export function ChatPage({
  base,
  conversationId,
  responder = cannedResponder,
  onNewChat,
  initialQuestion,
}: ChatPageProps) {
  const demo = useDemoFeatures()
  const chat = useChat(responder)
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
  const firstQuestion = chat.messages.find((m) => m.role === 'user')?.content

  const newChat = () => {
    chat.reset()
    setNoticeOpen(true)
    if (past || initialQuestion) onNewChat?.()
  }

  const title = past?.title ?? firstQuestion
  const meta = past
    ? `${dayOf(past) === 'Today' ? 'Today' : whenLabel(past)}, ${past.time} · Reading from ${past.sources.join(' and ')}`
    : 'Just now · Reading from all sources'

  return (
    <BrandingProvider value={CHAT_BRANDING}>
      <InSideMenu
        action={{ label: 'New chat', icon: <PlusIcon width={16} height={16} />, onSelect: newChat }}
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
                  <Button
                    variant="inverse"
                    size="sm"
                    icon={<PlusIcon width={14} height={14} />}
                    onClick={newChat}
                  >
                    New chat
                  </Button>
                  <Button variant="inverse" size="sm">
                    Share
                  </Button>
                </>
              }
            />
          )}
          <Conversation
            messages={shown}
            busy={chat.busy}
            queue={chat.queue}
            held={chat.held}
            onSubmit={chat.send}
            onStop={chat.stop}
            onSendNow={chat.sendNow}
            onSendQueuedNow={chat.sendQueuedNow}
            onEditQueued={chat.editQueued}
            onMoveQueued={chat.moveQueued}
            onRemoveQueued={chat.removeQueued}
            onHold={chat.hold}
            onResume={chat.resume}
            onClearQueue={chat.clearQueue}
            onRetry={chat.retry}
            chain={chat.chain}
            features={{ suggestions: demo.flags.suggestions, queue: demo.flags.queue }}
            suggestions={CHAT_SUGGESTIONS.map((text) => ({ text }))}
            showActions={demo.flags.actions}
            disclaimer={CHAT_BRANDING.disclaimer}
            quote={QUOTE}
            notice={
              noticeOpen ? (
                <Alert
                  variant="bar"
                  tone="warning"
                  title="Acme can make mistakes."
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
              <PageBand
                align="center"
                breadcrumbs={[{ label: 'Overview', href: `${base}/home` }, { label: 'Use' }]}
                title={`What should we work on, ${firstName}?`}
                description="It reads everything this tenant has connected: 14 sources, 1,171 documents."
              >
                <div className="mx-auto flex w-full max-w-[760px] flex-col gap-7">
                  {/* Lifted over the band, the glass would show the navy
                      through; here it is the solid panel. */}
                  <div className="[&_.glass]:bg-panel-solid">{composer}</div>
                  <div
                    role="group"
                    aria-label="Suggestions"
                    className="flex flex-wrap justify-center gap-1.5"
                  >
                    {CHAT_SUGGESTIONS.map((text) => (
                      <Button key={text} size="sm" onClick={() => chat.send(text)}>
                        {text}
                      </Button>
                    ))}
                  </div>
                  <ResumeList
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
            )}
          />
        </div>
      </CitationsProvider>
    </BrandingProvider>
  )
}
