import { useMemo, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { useInfinitePages } from '../../../components/load-more'
import { recentChats } from '../../fixtures/chat'
import { createChatPages, type ChatPagesOptions } from '../../fixtures/pagedChats'
import { waitForFirstChats } from '../../fixtures/waitForFirstChats'
import { RecentChatsPanel } from './recent-chats-panel'

const meta = {
  title: 'Chat/Components/RecentChatsPanel',
  component: RecentChatsPanel,
  tags: ['autodocs'],
  args: { chats: recentChats, activeId: 'current', onSelect: fn() },
  render: function RecentStory(args) {
    const [active, setActive] = useState(args.activeId)
    return <RecentChatsPanel {...args} activeId={active} onSelect={setActive} />
  },
  decorators: [(Story) => <div className="w-80">{Story()}</div>],
  parameters: {
    docs: {
      description: {
        component:
          'Recent conversations to switch between. Presentational — selection is UI-only. The list can grow: hand it `paging` (what `useInfinitePages` returns) and it shows placeholders while the first page loads and fetches ten more as the reader scrolls to the end.',
      },
    },
  },
} satisfies Meta<typeof RecentChatsPanel>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Empty: Story = { args: { chats: [] } }

/** One conversation: the current one, marked as such. */
export const SingleChat: Story = { args: { chats: recentChats.slice(0, 1) } }

/** Titles and snippets are cut to one line each so every row is the same height. */
export const LongTitles: Story = {
  args: {
    chats: [
      {
        id: 'current',
        title: 'Monthly support summary against the four-hour first reply target, all queues',
        snippet:
          'The priority queue is within policy, with a median first reply well inside four hours.',
        when: 'Active now',
      },
      {
        id: 'older',
        title: 'Refund approval limits for the support team after the March policy update',
        snippet: 'Two approvers are required above the single-signature limit for any refund.',
        when: 'Yesterday',
      },
    ],
  },
}

const noop = () => {}

/** The first page is on its way: placeholder rows, announced as loading. */
export const Loading: Story = {
  args: { chats: [], paging: { hasMore: true, loading: true, onLoadMore: noop } },
}

/** A page is in flight under the chats already listed. */
export const LoadingMore: Story = {
  args: { paging: { hasMore: true, loading: true, onLoadMore: noop, auto: false } },
}

/** More is waiting. The button is there for whoever does not scroll. */
export const MoreAvailable: Story = {
  args: { paging: { hasMore: true, onLoadMore: noop, auto: false } },
}

/** Scrolling stops asking after a failure; Retry asks again. */
export const FailedToLoadMore: Story = {
  args: { paging: { hasMore: true, error: true, onLoadMore: noop } },
}

/** Nothing came back at all, and Retry tries the first page again. */
export const FailedToLoad: Story = {
  args: { chats: [], paging: { hasMore: true, error: true, onLoadMore: noop } },
}

/** Everything loaded: the tail says so and stops. */
export const End: Story = {
  args: { paging: { hasMore: false, onLoadMore: noop } },
}

/** Loaded, and there were none: it says so instead of showing a blank. */
export const NothingYet: Story = {
  args: { chats: [], paging: { hasMore: false, onLoadMore: noop } },
}

/** The panel's words, in the host's language. */
export const CustomLabels: Story = {
  args: {
    paging: {
      hasMore: true,
      onLoadMore: noop,
      auto: false,
      labels: { loadMore: 'Mostrar más', loading: 'Cargando…' },
    },
  },
}

const untilFirstPage: Story['play'] = ({ canvasElement }) => waitForFirstChats(canvasElement)

/** The host half: `useInfinitePages` over a pretend `?page=` endpoint, ten chats a page. */
function PagedHost({ pages, auto }: { pages?: ChatPagesOptions; auto?: boolean }) {
  const fetchPage = useMemo(() => createChatPages(pages), [pages])
  const { items, paging } = useInfinitePages(fetchPage, { size: 10, getId: (chat) => chat.id })
  const [active, setActive] = useState('chat-1')
  return (
    <div
      role="region"
      aria-label="Recent chats"
      tabIndex={0}
      className="h-96 overflow-y-auto rounded-surface border border-line bg-panel-solid p-2"
    >
      <RecentChatsPanel
        chats={items}
        activeId={active}
        onSelect={setActive}
        paging={{ ...paging, auto }}
      />
    </div>
  )
}

/**
 * Placeholders, then ten chats; scroll to the end and ten more arrive, until
 * the history runs out (47 here). `paging={paging}` is the whole wiring.
 */
export const LoadsOnScroll: Story = {
  render: () => <PagedHost />,
  play: untilFirstPage,
}

const FAIL_ON_PAGE_TWO = { failOnce: 2 }

/** The second page fails once. Scrolling leaves it alone; Retry fetches it. */
export const FailsThenRecovers: Story = {
  render: () => <PagedHost pages={FAIL_ON_PAGE_TWO} />,
  play: untilFirstPage,
}

/** `auto` off: nothing loads until the button is pressed. */
export const ButtonOnly: Story = {
  render: () => <PagedHost auto={false} />,
  play: untilFirstPage,
}
