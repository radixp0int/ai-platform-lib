// What an app writes against the entry points, and only the entry points: the
// package root for the generic tiers, `/chat` for the chat area. Nothing here
// reaches into a component's folder, so it fails if a piece an app needs is
// not published, or if its types stop lining up with the hook that feeds it.
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { useInfinitePages, type FetchPage, type ListPaging } from '../src'
import {
  ChatMenuBody,
  Conversation,
  ConversationSkeleton,
  RecentChatsPanel,
  type ChatMenuBodyProps,
  type ChatMenuProps,
  type ConversationProps,
  type ConversationSkeletonProps,
  type RecentChat,
  type RecentChatsPanelProps,
} from '../src/chat'

const HISTORY: RecentChat[] = Array.from({ length: 25 }, (_, index) => ({
  id: `chat-${index + 1}`,
  title: `Chat ${index + 1}`,
  snippet: `Snippet ${index + 1}`,
  when: 'Today',
}))

/** A `?page=` endpoint over the history, as an app's own fetch would be. */
const fetchChats: FetchPage<RecentChat> = async ({ page, size, sort }) => {
  const content = HISTORY.slice((page - 1) * size, page * size)
  const totalPages = Math.ceil(HISTORY.length / size)
  return {
    content,
    page,
    size,
    elements: content.length,
    offset: (page - 1) * size + 1,
    first: page === 1,
    last: page >= totalPages,
    totalElements: HISTORY.length,
    totalPages,
    sort,
  }
}

// The same value has to be accepted by every list that pages, with no cast.
const paging: ListPaging = {
  hasMore: true,
  loading: false,
  error: false,
  onLoadMore: () => {},
  auto: false,
  lead: 200,
  labels: { loadMore: 'More' },
  loadingLabel: 'Loading…',
}
const forPanel: RecentChatsPanelProps['paging'] = paging
const forMenu: ChatMenuProps['recentPaging'] = paging
const forMenuBody: ChatMenuBodyProps['recentPaging'] = paging
const loading: ConversationProps['loading'] = true
const skeleton: ConversationSkeletonProps = { label: 'Loading…', className: 'py-6' }

describe('the public API for loading and paging', () => {
  it('publishes what an app needs from each entry point', () => {
    expect([Conversation, ConversationSkeleton, RecentChatsPanel, ChatMenuBody]).toSatisfy(
      (pieces: unknown[]) => pieces.every((piece) => typeof piece === 'function'),
    )
    expect(useInfinitePages).toBeTypeOf('function')
    expect([forPanel, forMenu, forMenuBody, loading, skeleton]).toHaveLength(5)
  })

  it('draws the skeleton on its own, for a host that lays out its own thread', () => {
    render(<ConversationSkeleton label="Opening the chat…" />)
    expect(screen.getByRole('status')).toHaveTextContent('Opening the chat…')
  })

  it('pages a RecentChatsPanel from `useInfinitePages` with `paging={paging}` alone', async () => {
    function Host() {
      const { items, paging } = useInfinitePages(fetchChats, { size: 10, getId: (c) => c.id })
      // `auto` is off only because jsdom never scrolls; the app would not set it.
      return (
        <RecentChatsPanel
          chats={items}
          activeId="chat-1"
          onSelect={() => {}}
          paging={{ ...paging, auto: false }}
        />
      )
    }
    render(<Host />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading recent chats…')

    const rows = () => screen.getAllByRole('button', { name: /^Chat \d+/ })
    await waitFor(() => expect(rows()).toHaveLength(10))
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }))
    await waitFor(() => expect(rows()).toHaveLength(20))
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }))
    await waitFor(() => expect(rows()).toHaveLength(25))
    expect(screen.getByText('You have reached the end.')).toBeInTheDocument()
  })

  it('pages the chat menu’s Recent list the same way', async () => {
    function Host() {
      const { items, paging } = useInfinitePages(fetchChats, { size: 10, getId: (c) => c.id })
      return (
        <ChatMenuBody
          recentChats={items}
          recentPaging={{ ...paging, auto: false }}
          facets={{ groups: [], selection: {}, onSelectionChange: () => {}, total: 0 }}
          onNewChat={() => {}}
        />
      )
    }
    render(<Host />)
    // Before the first page lands — nothing has been awaited yet — there is
    // no count, and the placeholders wait folded away with the list.
    const toggle = screen.getByRole('button', { name: /^Recent/ })
    expect(toggle).toHaveTextContent(/^Recent$/)
    expect(screen.getByText('Loading recent chats…')).toBeInTheDocument()

    await userEvent.click(toggle)
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(10))
    expect(toggle).toHaveTextContent('10+')
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }))
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(20))
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }))
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(25))
    expect(toggle).toHaveTextContent(/^Recent25$/)
    expect(screen.getByText('You have reached the end.')).toBeInTheDocument()
  })
})
