import { useMemo } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn, userEvent, within } from 'storybook/test'
import { useInfinitePages } from '../../../components/load-more'
import { createChatPages, type ChatPagesOptions } from '../../fixtures/pagedChats'
import { recentChats } from '../../fixtures/recentChats'
import { waitForFirstChats } from '../../fixtures/waitForFirstChats'
import { ChatMenuBody } from './chat-menu-body'

const meta = {
  title: 'Chat/Components/Chat menu body',
  component: ChatMenuBody,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      // Drawn the way the platform menu's panel holds it: its width and padding.
      <aside className="flex h-[640px] w-65 flex-col border-r border-line bg-panel-solid p-3">
        <Story />
      </aside>
    ),
  ],
  args: {
    inset: true,
    recentChats,
    facets: { groups: [], selection: {}, onSelectionChange: () => {}, total: 0 },
    onNewChat: fn(),
    onSelectChat: fn(),
  },
} satisfies Meta<typeof ChatMenuBody>
export default meta
type Story = StoryObj<typeof meta>

export const InThePanel: Story = {}

/** Nothing to resume: the list is empty and says how many. */
export const NoHistory: Story = { args: { recentChats: [] } }

/** On its own, with the side padding the standalone sidebar gives it. */
export const NotInset: Story = { args: { inset: false } }

/** Recent starts folded; these stories open it, since it is what they show. */
const openRecent: Story['play'] = async ({ canvasElement }) => {
  await userEvent.click(within(canvasElement).getByRole('button', { name: /^Recent/ }))
}

/** For the paged stories: open Recent and wait for its first page. */
const openPagedRecent: Story['play'] = async (context) => {
  await openRecent(context)
  await waitForFirstChats(context.canvasElement)
}

const noop = () => {}

/** The first page is on its way: placeholder rows under Recent, and no count yet. */
export const Loading: Story = {
  args: { recentChats: [], recentPaging: { hasMore: true, loading: true, onLoadMore: noop } },
  play: openRecent,
}

/** With `recentPaging` the list is no longer cut at six: it scrolls, and a page is in flight at its end. */
export const LoadingMore: Story = {
  args: {
    recentPaging: { hasMore: true, loading: true, onLoadMore: noop, auto: false },
  },
  play: openRecent,
}

/** Scrolling stops asking after a failure; Retry asks again. */
export const FailedToLoadMore: Story = {
  args: { recentPaging: { hasMore: true, error: true, onLoadMore: noop } },
  play: openRecent,
}

/** The host half: `useInfinitePages` over a pretend `?page=` endpoint, ten chats a page. */
function PagedMenu({ pages }: { pages?: ChatPagesOptions }) {
  const fetchPage = useMemo(() => createChatPages(pages), [pages])
  const { items, paging } = useInfinitePages(fetchPage, { size: 10, getId: (chat) => chat.id })
  return (
    <ChatMenuBody
      inset
      recentChats={items}
      recentPaging={paging}
      facets={{ groups: [], selection: {}, onSelectionChange: () => {}, total: 0 }}
      onNewChat={noop}
      onSelectChat={noop}
    />
  )
}

/**
 * Placeholders, then ten chats; scroll Recent to its end and ten more arrive,
 * and the count reads "10+" until the history runs out. `recentPaging={paging}`
 * is the whole wiring.
 */
export const LoadsOnScroll: Story = {
  render: () => <PagedMenu />,
  play: openPagedRecent,
}

const FAIL_ON_PAGE_TWO = { failOnce: 2 }

/** The second page fails once. Scrolling leaves it alone; Retry fetches it. */
export const FailsThenRecovers: Story = {
  render: () => <PagedMenu pages={FAIL_ON_PAGE_TWO} />,
  play: openPagedRecent,
}
