import { useState } from 'react'
import { FacetFilters } from '../../../components/facet-filters'
import { LoadMore } from '../../../components/load-more'
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ComposeIcon,
  SearchIcon,
} from '../../../primitives/icons'
import { Skeleton } from '../../../primitives/skeleton'
import { MenuAction } from './menu-action'
import type { ChatMenuProps } from './types'

/** How many conversations the list shows once Recent is expanded. Six fills
 *  the space without pushing what is under it below the fold, and a list that
 *  scrolls its own history competes with the transcript for the same gesture.
 *
 *  Recent starts folded: Filters is the section that earns the scroll area,
 *  because a facet list with counts is something you work in, while a history
 *  list is something you glance at. */
const RECENT_LIMIT = 6

/** Placeholder rows while the first page loads: a title's width each. */
const PLACEHOLDER_WIDTHS = ['72%', '58%', '84%', '64%'] as const

export type ChatMenuBodyProps = Pick<
  ChatMenuProps,
  'recentChats' | 'recentPaging' | 'facets' | 'onSelectChat' | 'onNewChat'
> & {
  /** Desktop-only slim icon-rail state, for the standalone menu. */
  collapsed?: boolean
  /** Given, the menu can be collapsed to an icon rail, and this is called to do it. */
  onToggleCollapse?: () => void
  /**
   * In the platform's side panel, which already pads its contents: no side
   * padding of the body's own.
   */
  inset?: boolean
}

/**
 * What the chat menu holds, apart from the shell around it: New chat, search,
 * the filters, and recent conversations. The standalone `ChatMenu` frames it in
 * its own sidebar; the platform shell draws it in the side menu's panel, so
 * there is one list of what a chat's menu does and two places it can sit.
 *
 * Recent shows six chats and stops, unless it is given `recentPaging`: then it
 * lists what has loaded in a box that scrolls and loads the next page at the end.
 */
export function ChatMenuBody({
  recentChats,
  recentPaging,
  facets,
  onSelectChat,
  onNewChat,
  collapsed = false,
  onToggleCollapse,
  inset = false,
}: ChatMenuBodyProps) {
  const [recentOpen, setRecentOpen] = useState(false)
  const {
    loadingLabel = 'Loading recent chats…',
    hasMore = false,
    loading = false,
    onLoadMore,
    ...tail
  } = recentPaging ?? {}
  const paged = !!onLoadMore
  const failed = tail.error != null && tail.error !== false
  // The first page is on its way: nothing to list yet, and it is not a failure.
  const starting = recentChats.length === 0 && loading && !failed
  // Nothing listed, nothing coming, nothing wrong: no tail to draw.
  const settled = recentChats.length === 0 && !failed && !hasMore
  const recent = paged ? recentChats : recentChats.slice(0, RECENT_LIMIT)
  const side = inset ? '' : `px-4 ${collapsed ? 'lg:px-3' : ''}`

  return (
    <>
      <div className={side}>
        <button
          type="button"
          onClick={onNewChat}
          title="New chat"
          className={`flex w-full items-center gap-2.5 rounded-control bg-panel-solid px-4 py-3 text-sm font-semibold text-ink-strong shadow-sm ring-1 ring-line transition hover:shadow-md hover:ring-accent/40 ${
            collapsed ? 'lg:justify-center lg:px-0' : ''
          }`}
        >
          <ComposeIcon className="shrink-0 text-accent" />
          <span className={collapsed ? 'lg:hidden' : ''}>New chat</span>
        </button>
      </div>

      <nav className={`mt-4 flex min-h-0 flex-1 flex-col gap-0.5 overflow-hidden pb-3 ${side}`}>
        <MenuAction icon={<SearchIcon />} label="Search chat" collapsed={collapsed} />

        {/* The section that replaced Library. Everything it needs arrives as
            props — counts, selection, the lookup page — so the library
            component stays host-agnostic and the host's facet hook is the only
            piece that talks to real endpoints. */}
        <FacetFilters
          className={collapsed ? '' : 'min-h-0 flex-1'}
          {...facets}
          railCollapsed={collapsed}
          onExpandRail={onToggleCollapse}
        />

        {/* Recent conversations — too detailed for the slim rail, so hidden
            when collapsed, and folded by default now that Filters owns the
            scroll area. A flat list, newest first: grouping by persona
            buried the thing people actually scan for (the conversation's
            title) under a heading they already know, and split six items
            into three stubby groups. */}
        <div className={`shrink-0 border-t border-line pt-1 ${collapsed ? 'lg:hidden' : ''}`}>
          <button
            type="button"
            onClick={() => setRecentOpen((v) => !v)}
            aria-expanded={recentOpen}
            className="flex w-full items-center gap-2 rounded-control px-2 py-2 text-left transition hover:bg-panel"
          >
            {recentOpen ? (
              <ChevronDownIcon width={13} height={13} className="shrink-0 text-ink-soft" />
            ) : (
              <ChevronRightIcon width={13} height={13} className="shrink-0 text-ink-soft" />
            )}
            <span className="flex-1 text-label font-semibold tracking-[0.14em] text-ink-soft uppercase">
              Recent
            </span>
            {!starting && (
              <span className="text-label text-ink-soft tabular-nums">
                {recentChats.length}
                {paged && hasMore ? '+' : ''}
              </span>
            )}
          </button>

          {starting ? (
            <div role="status" aria-busy="true" hidden={!recentOpen} className="pb-1">
              <span className="sr-only">{loadingLabel}</span>
              {PLACEHOLDER_WIDTHS.map((width, index) => (
                // The same box as a row, so the list does not shift when the chats arrive.
                <div key={index} aria-hidden className="flex h-[31.5px] items-center gap-2 px-2">
                  <Skeleton className="h-[13px]" style={{ width }} />
                  <Skeleton className="ml-auto h-[11px] w-6 shrink-0" />
                </div>
              ))}
            </div>
          ) : (
            // Scrolls only when it pages: the six-row list never needs to, and
            // a box that scrolls with nothing to scroll to just eats the wheel.
            <div className={paged && recentOpen ? 'max-h-60 overflow-y-auto' : undefined}>
              <ul hidden={!recentOpen}>
                {recent.map(({ id, title, when }) => (
                  <li key={id}>
                    <button
                      type="button"
                      title={title}
                      onClick={() => onSelectChat?.(id)}
                      className="group flex w-full items-baseline gap-2 rounded-control px-2 py-1.5 text-left transition hover:bg-panel"
                    >
                      <span className="min-w-0 flex-1 truncate text-ui-sm text-ink-soft transition group-hover:text-ink">
                        {title}
                      </span>
                      <span className="shrink-0 text-label text-ink-soft/70">{when}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {onLoadMore && recentOpen && !settled && (
                <LoadMore
                  {...tail}
                  hasMore={hasMore}
                  loading={loading}
                  onLoadMore={onLoadMore}
                  className="!py-2"
                />
              )}
            </div>
          )}
        </div>
      </nav>
    </>
  )
}
