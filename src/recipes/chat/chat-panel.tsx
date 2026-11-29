import { ConversationPanel, type ConversationLink } from '../../chat/components/conversation-panel'
import { CONVERSATIONS, dayOf, type PastConversation } from '../../fixtures/platform/conversations'

/** The panel's headings under Pinned, in order. Older chats are on the History page. */
const GROUPS = [
  { label: 'Today', of: (c: PastConversation) => dayOf(c) === 'Today' },
  { label: 'Yesterday', of: (c: PastConversation) => dayOf(c) === 'Yesterday' },
  { label: 'Previous 7 days', of: (c: PastConversation) => dayOf(c) === 'This week' },
]

export type ChatPanelProps = {
  base: string
  /** The conversation open on the page, marked in the list. */
  currentId?: string
  /** On the History page: its row is marked. */
  onHistory?: boolean
  /** A chat started on this page, not saved yet: listed first under Today. */
  fresh?: { title: string; sub: string }
}

/**
 * The sample conversations in a `ConversationPanel`, with the pinned ones
 * first. The page adds it to the shell's panel with `InSideMenu`.
 */
export function ChatPanel({ base, currentId, onHistory = false, fresh }: ChatPanelProps) {
  const link = (c: PastConversation): ConversationLink => ({
    id: c.id,
    title: c.title,
    sub: c.note ?? c.area,
    href: `${base}/chat/c/${c.id}`,
  })
  return (
    <ConversationPanel
      sections={[
        { label: 'Pinned', items: CONVERSATIONS.filter((c) => c.pinned).map(link) },
        ...GROUPS.map((group) => ({
          label: group.label,
          items: CONVERSATIONS.filter((c) => !c.pinned && group.of(c)).map(link),
        })),
      ]}
      searchable={CONVERSATIONS.map(link)}
      currentId={currentId}
      history={{
        href: `${base}/chat/history`,
        sub: `${CONVERSATIONS.length} conversations`,
        current: onHistory,
      }}
      fresh={fresh && { section: 'Today', ...fresh }}
    />
  )
}
