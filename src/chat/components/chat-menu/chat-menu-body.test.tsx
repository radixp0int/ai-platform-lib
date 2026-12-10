import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatMenuBodyProps } from './chat-menu-body'
import { ChatMenuBody } from './chat-menu-body'

// The facet list is a component of its own, with its own tests.
vi.mock('../../../components/facet-filters', () => ({
  FacetFilters: (props: {
    className?: string
    railCollapsed?: boolean
    onExpandRail?: () => void
  }) => (
    <div
      data-testid="facets"
      data-collapsed={String(props.railCollapsed)}
      className={props.className}
    >
      <button type="button" onClick={props.onExpandRail}>
        Expand filters
      </button>
    </div>
  ),
}))

/**
 * jsdom's observer never fires, so a test that scrolls brings its own: it
 * records the observers a mounted tail has running and lets the test say that
 * one has come into view.
 */
function watchTail() {
  const live = new Set<{ callback: IntersectionObserverCallback }>()
  class Observer {
    entry = { callback: () => {} } as { callback: IntersectionObserverCallback }
    constructor(callback: IntersectionObserverCallback) {
      this.entry.callback = callback
    }
    observe() {
      live.add(this.entry)
    }
    disconnect() {
      live.delete(this.entry)
    }
  }
  vi.stubGlobal('IntersectionObserver', Observer)
  return () =>
    live.forEach(({ callback }) =>
      callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver),
    )
}

afterEach(() => vi.unstubAllGlobals())

const CHATS = Array.from({ length: 8 }, (_, i) => ({
  id: `c${i}`,
  title: `Chat ${i}`,
  when: `${i}d`,
}))
const setup = (props: Partial<ChatMenuBodyProps> = {}) =>
  render(
    <ChatMenuBody
      recentChats={CHATS}
      facets={{} as ChatMenuBodyProps['facets']}
      onNewChat={() => {}}
      {...props}
    />,
  )

describe('ChatMenuBody', () => {
  it('starts a new chat', async () => {
    const onNewChat = vi.fn()
    setup({ onNewChat })
    await userEvent.click(screen.getByRole('button', { name: 'New chat' }))
    expect(onNewChat).toHaveBeenCalledTimes(1)
  })

  it('has a search action and the facet filters', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Search chat' })).toBeInTheDocument()
    expect(screen.getByTestId('facets')).toHaveClass('min-h-0', 'flex-1')
  })

  it('keeps recent chats folded until they are opened, and counts them', async () => {
    setup()
    const toggle = screen.getByRole('button', { name: /Recent/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveTextContent('8')
    expect(screen.getByRole('list', { hidden: true })).toHaveAttribute('hidden')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('list')).not.toHaveAttribute('hidden')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('shows the first six chats, and opens the one picked', async () => {
    const onSelectChat = vi.fn()
    setup({ onSelectChat })
    await userEvent.click(screen.getByRole('button', { name: /Recent/ }))
    expect(screen.getAllByRole('listitem')).toHaveLength(6)
    await userEvent.click(screen.getByRole('button', { name: /^Chat 2/ }))
    expect(onSelectChat).toHaveBeenCalledWith('c2')
  })

  it('does nothing when a chat is picked and no one is listening', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: /Recent/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Chat 0/ }))
    expect(screen.getByRole('list')).toBeInTheDocument()
  })

  it('tells the filters when the rail is collapsed, and lets them expand it', async () => {
    const onToggleCollapse = vi.fn()
    setup({ collapsed: true, onToggleCollapse })
    expect(screen.getByTestId('facets')).toHaveAttribute('data-collapsed', 'true')
    expect(screen.getByTestId('facets')).not.toHaveClass('flex-1')
    await userEvent.click(screen.getByRole('button', { name: 'Expand filters' }))
    expect(onToggleCollapse).toHaveBeenCalledTimes(1)
  })

  it('hides its labels and recent list on a wide screen when collapsed', () => {
    setup({ collapsed: true })
    expect(screen.getByText('New chat')).toHaveClass('lg:hidden')
    expect(screen.getByRole('button', { name: /Recent/ }).parentElement).toHaveClass('lg:hidden')
  })

  it('keeps its own side padding, unless the panel around it pads already', () => {
    const { container, rerender } = setup()
    expect(container.querySelector('nav')).toHaveClass('px-4')
    rerender(
      <ChatMenuBody
        recentChats={CHATS}
        facets={{} as ChatMenuBodyProps['facets']}
        onNewChat={() => {}}
        inset
      />,
    )
    expect(container.querySelector('nav')?.className).not.toContain('px-4')
  })

  describe('recent chats that page', () => {
    const open = () => userEvent.click(screen.getByRole('button', { name: /^Recent/ }))
    const more = { hasMore: true, onLoadMore: () => {}, auto: false }

    it('lists every chat that has loaded, not just the first six, in a box that scrolls', async () => {
      setup({ recentPaging: more })
      await open()
      expect(screen.getAllByRole('listitem')).toHaveLength(8)
      expect(screen.getByRole('list').parentElement).toHaveClass('max-h-60', 'overflow-y-auto')
    })

    it('does not scroll the six-row list, which has nothing to scroll to', async () => {
      setup()
      await open()
      expect(screen.getByRole('list').parentElement).not.toHaveClass('overflow-y-auto')
    })

    it('counts what has loaded, with a plus while more is waiting', () => {
      const { rerender } = setup({ recentPaging: more })
      expect(screen.getByRole('button', { name: /^Recent/ })).toHaveTextContent('8+')
      rerender(
        <ChatMenuBody
          recentChats={CHATS}
          facets={{} as ChatMenuBodyProps['facets']}
          onNewChat={() => {}}
          recentPaging={{ ...more, hasMore: false }}
        />,
      )
      expect(screen.getByRole('button', { name: /^Recent/ })).toHaveTextContent(/^Recent8$/)
    })

    it('keeps the tail folded away with the list, and asks for more once it is open', async () => {
      const onLoadMore = vi.fn()
      setup({ recentPaging: { ...more, onLoadMore } })
      expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
      await open()
      await userEvent.click(screen.getByRole('button', { name: 'Load more' }))
      expect(onLoadMore).toHaveBeenCalledOnce()
      await open()
      expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
    })

    it('still opens a chat from the longer list', async () => {
      const onSelectChat = vi.fn()
      setup({ recentPaging: more, onSelectChat })
      await open()
      await userEvent.click(screen.getByRole('button', { name: /^Chat 7/ }))
      expect(onSelectChat).toHaveBeenCalledWith('c7')
    })

    it('shows the next page in flight under the chats it has', async () => {
      setup({ recentPaging: { ...more, loading: true } })
      await open()
      expect(screen.getAllByRole('listitem')).toHaveLength(8)
      expect(screen.getByRole('button', { name: 'Loading more…' })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
    })

    it('says a page failed and offers Retry', async () => {
      const onLoadMore = vi.fn()
      setup({ recentPaging: { ...more, error: true, onLoadMore } })
      await open()
      expect(screen.getByRole('alert')).toHaveTextContent('Could not load more.')
      await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
      expect(onLoadMore).toHaveBeenCalledOnce()
    })

    it('says the history has ended', async () => {
      setup({ recentPaging: { ...more, hasMore: false } })
      await open()
      expect(screen.getByText('You have reached the end.')).toBeInTheDocument()
    })

    it('takes translated labels for the tail', async () => {
      setup({ recentPaging: { ...more, labels: { loadMore: 'Mostrar más' } } })
      await open()
      expect(screen.getByRole('button', { name: 'Mostrar más' })).toBeInTheDocument()
    })

    it('asks for the next page when the reader scrolls to the end of the list', async () => {
      const reachTheEnd = watchTail()
      const onLoadMore = vi.fn()
      setup({ recentPaging: { hasMore: true, onLoadMore } })
      reachTheEnd()
      expect(onLoadMore).not.toHaveBeenCalled() // folded: nothing to scroll
      await open()
      reachTheEnd()
      expect(onLoadMore).toHaveBeenCalledOnce()
    })

    it('draws no tail for a history that is empty and complete', async () => {
      setup({ recentChats: [], recentPaging: { hasMore: false, onLoadMore: () => {} } })
      await open()
      expect(screen.queryByText('You have reached the end.')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: /^Recent/ })).toHaveTextContent('0')
    })

    describe('while the first page loads', () => {
      const loading = { hasMore: true, loading: true, onLoadMore: () => {} }

      it('shows placeholders when opened, announced as loading, with no count', async () => {
        setup({ recentChats: [], recentPaging: loading })
        const status = screen.getByRole('status', { hidden: true })
        expect(status).toHaveAttribute('hidden')
        await open()
        expect(screen.getByRole('status')).toHaveTextContent('Loading recent chats…')
        expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true')
        expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: /^Recent/ })).toHaveTextContent(/^Recent$/)
      })

      it('takes the host’s words for the screen reader', async () => {
        setup({
          recentChats: [],
          recentPaging: { ...loading, loadingLabel: 'Cargando chats…' },
        })
        await open()
        expect(screen.getByRole('status')).toHaveTextContent('Cargando chats…')
      })

      it('gives way to the chats, and the count, when they arrive', async () => {
        const { rerender } = setup({ recentChats: [], recentPaging: loading })
        await open()
        rerender(
          <ChatMenuBody
            recentChats={CHATS}
            facets={{} as ChatMenuBodyProps['facets']}
            onNewChat={() => {}}
            recentPaging={{ ...loading, loading: false, auto: false }}
          />,
        )
        expect(screen.queryByText('Loading recent chats…')).not.toBeInTheDocument()
        expect(screen.getAllByRole('listitem')).toHaveLength(8)
        expect(screen.getByRole('button', { name: /^Recent/ })).toHaveTextContent('8+')
      })

      it('shows the error, not the placeholders, if the first page fails', async () => {
        setup({ recentChats: [], recentPaging: { ...loading, error: true } })
        await open()
        expect(screen.queryByText('Loading recent chats…')).not.toBeInTheDocument()
        expect(screen.getByRole('alert')).toBeInTheDocument()
      })
    })
  })
})
