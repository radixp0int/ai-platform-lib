import { SectionCard } from '../../components/section-card'
import { CONVERSATIONS, whenLabel } from '../../fixtures/platform/conversations'
import { ButtonLink } from '../../primitives/button'
import { ChatIcon, ChevronRightIcon } from '../../primitives/icons'
import { Link } from '../../primitives/link'

/** The same conversations as Chat history, ordered by the latest message rather than pin status. */
const recent = CONVERSATIONS.toSorted(
  (a, b) => a.daysAgo - b.daysAgo || b.time.localeCompare(a.time),
).slice(0, 6)

export function RecentConversations({ base }: { base: string }) {
  return (
    <SectionCard
      title="Your recent conversations"
      description="Pick up where you left off. Most recent first."
      action={
        <ButtonLink href={`${base}/chat`} variant="secondary">
          New chat
        </ButtonLink>
      }
      className="bg-panel-solid"
      footer={<Link href={`${base}/chat/history`}>View all conversations ›</Link>}
    >
      <ul className="divide-y divide-line">
        {recent.map((conversation) => (
          <li key={conversation.id}>
            <Link
              variant="plain"
              href={`${base}/chat/c/${conversation.id}`}
              className="flex min-w-0 items-center gap-3 px-5 py-4 text-ink transition hover:bg-tint/5 max-sm:px-3"
            >
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center rounded-control bg-chip text-chip-fg max-sm:hidden"
              >
                <ChatIcon width={18} height={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-ink-strong">
                  {conversation.title}
                </span>
                <span className="mt-1 block truncate text-ui-small text-ink-soft">
                  {conversation.lastAnswer}
                </span>
                <span className="mt-1.5 block text-xs text-ink-soft">
                  {whenLabel(conversation)} · {conversation.messages} messages
                </span>
              </span>
              <ChevronRightIcon width={16} height={16} className="shrink-0 text-ink-soft" />
            </Link>
          </li>
        ))}
      </ul>
    </SectionCard>
  )
}
