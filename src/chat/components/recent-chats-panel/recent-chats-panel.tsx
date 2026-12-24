import { LoadMore } from '../../../components/load-more'
import { Skeleton } from '../../../primitives/skeleton'
import type { RecentChatsPanelProps } from './types'

/** Placeholder rows while the first page loads, each with its own line lengths. */
const PLACEHOLDERS = [
  ['62%', '88%'],
  ['48%', '74%'],
  ['70%', '82%'],
  ['56%', '66%'],
  ['64%', '90%'],
] as const

/**
 * Recent conversations to switch between. Selection is UI only for now.
 *
 * The list can grow: give it `paging` and it shows placeholders while the
 * first page loads, then fetches the next page as the reader scrolls to the
 * end. It fetches nothing itself.
 */
export function RecentChatsPanel({
  className = '',
  chats,
  activeId,
  onSelect,
  paging,
  empty,
  emptyLabel,
}: RecentChatsPanelProps) {
  const nothing = empty ?? emptyLabel ?? 'No recent chats yet.'
  const {
    loadingLabel = 'Loading recent chats…',
    hasMore = false,
    loading = false,
    onLoadMore,
    ...tail
  } = paging ?? {}
  const failed = tail.error != null && tail.error !== false
  // The first page is on its way: nothing to list yet, and it is not a failure.
  const starting = chats.length === 0 && loading && !failed

  if (starting) {
    return (
      <div role="status" aria-busy="true" className={`flex flex-col gap-1 ${className}`}>
        <span className="sr-only">{loadingLabel}</span>
        {PLACEHOLDERS.map(([title, snippet], index) => (
          // The same box as a row — border, padding and line heights — so
          // the list does not shift when the chats replace it.
          <div key={index} aria-hidden className="border border-transparent px-3 py-2">
            <div className="flex h-[19.5px] items-center">
              <Skeleton className="h-[13px]" style={{ width: title }} />
            </div>
            <div className="mt-0.5 flex h-4 items-center">
              <Skeleton className="h-[11px]" style={{ width: snippet }} />
            </div>
          </div>
        ))}
      </div>
    )
  }

  // Nothing listed, nothing coming, nothing wrong: say so, and skip the tail.
  const settled = chats.length === 0 && !failed && !hasMore

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {settled && nothing !== '' && (
        <div className="px-3 py-2 text-xs text-ink-soft">{nothing}</div>
      )}
      {chats.map((chat) => {
        const active = chat.id === activeId
        return (
          <button
            key={chat.id}
            type="button"
            onClick={() => onSelect(chat.id)}
            aria-current={active || undefined}
            className={`rounded-control border px-3 py-2 text-left transition ${
              active ? 'border-accent bg-tint/6' : 'border-transparent hover:bg-tint/6'
            }`}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="truncate text-ui-sm font-semibold text-ink-strong">
                {chat.title}
              </span>
              <span
                className={`shrink-0 text-2xs ${
                  active ? 'font-medium text-accent-fg' : 'text-ink-soft'
                }`}
              >
                {chat.when}
              </span>
            </span>
            <span className="mt-0.5 block truncate text-xs text-ink-soft">{chat.snippet}</span>
          </button>
        )
      })}
      {onLoadMore && !settled && (
        <LoadMore
          {...tail}
          hasMore={hasMore}
          loading={loading}
          onLoadMore={onLoadMore}
          className="!py-2"
        />
      )}
    </div>
  )
}
