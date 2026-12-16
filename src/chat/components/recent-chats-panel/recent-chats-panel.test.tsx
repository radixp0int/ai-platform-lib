import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RecentChatsPanel } from './recent-chats-panel'
import type { RecentChatsPanelProps } from './types'

const CHATS = [
  { id: 'a', title: 'Renewal terms', snippet: 'Waiting on legal', when: '09:14' },
  { id: 'b', title: 'Vendor audit', snippet: 'Three findings', when: 'Yesterday' },
]

/**
 * jsdom's observer never fires, so a test that scrolls brings its own: it
 * records the observers a mounted tail has running and lets the test say that
 * one has come into view.
 */
function watchTail() {
  const live = new Set<{ callback: IntersectionObserverCallback }>()
  let created = 0
  class Observer {
    entry = { callback: () => {} } as { callback: IntersectionObserverCallback }
    constructor(callback: IntersectionObserverCallback) {
      this.entry.callback = callback
      created += 1
    }
    observe() {
      live.add(this.entry)
    }
    disconnect() {
      live.delete(this.entry)
    }
  }
  vi.stubGlobal('IntersectionObserver', Observer)
  return {
    get created() {
      return created
    },
    reachTheEnd: () =>
      live.forEach(({ callback }) =>
        callback(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          {} as IntersectionObserver,
        ),
      ),
  }
}

afterEach(() => vi.unstubAllGlobals())

const setup = (props: Partial<RecentChatsPanelProps> = {}) =>
  render(<RecentChatsPanel chats={CHATS} activeId="a" onSelect={() => {}} {...props} />)

describe('RecentChatsPanel', () => {
  it('lists each chat with its time and a line from it', () => {
    setup()
    expect(screen.getByText('Renewal terms')).toBeInTheDocument()
    expect(screen.getByText('Three findings')).toBeInTheDocument()
    expect(screen.getByText('Yesterday')).toBeInTheDocument()
  })

  it('marks the open chat as current', () => {
    setup({ activeId: 'b' })
    expect(screen.getByRole('button', { name: /Vendor audit/ })).toHaveAttribute(
      'aria-current',
      'true',
    )
    expect(screen.getByRole('button', { name: /Renewal terms/ })).not.toHaveAttribute(
      'aria-current',
    )
    expect(screen.getByText('Yesterday')).toHaveClass('text-accent-fg')
  })

  it('opens the chat picked', async () => {
    const onSelect = vi.fn()
    setup({ onSelect })
    await userEvent.click(screen.getByRole('button', { name: /Vendor audit/ }))
    expect(onSelect).toHaveBeenCalledWith('b')
  })

  describe('with no chats', () => {
    it('says so, in the host’s words when given', () => {
      const { rerender } = setup({ chats: [] })
      expect(screen.getByText('No recent chats yet.')).toBeInTheDocument()
      rerender(
        <RecentChatsPanel chats={[]} activeId="" onSelect={() => {}} emptyLabel="Nada todavía." />,
      )
      expect(screen.getByText('Nada todavía.')).toBeInTheDocument()
    })

    it('shows nothing for an empty emptyLabel, as the panel did before it said anything', () => {
      const { container } = render(
        <RecentChatsPanel chats={[]} activeId="" onSelect={() => {}} emptyLabel="" />,
      )
      expect(container.firstElementChild).toBeEmptyDOMElement()
    })

    it('does not say so while more is on the way', () => {
      setup({ chats: [], paging: { hasMore: true, onLoadMore: () => {} } })
      expect(screen.queryByText('No recent chats yet.')).not.toBeInTheDocument()
    })

    it('says so, with no end line, once paging has run out of chats', () => {
      setup({ chats: [], paging: { hasMore: false, onLoadMore: () => {} } })
      expect(screen.getByText('No recent chats yet.')).toBeInTheDocument()
      expect(screen.queryByText('You have reached the end.')).not.toBeInTheDocument()
    })
  })

  describe('while the first page loads', () => {
    const loading = { hasMore: true, loading: true, onLoadMore: () => {} }

    it('shows placeholders, announced as loading, and no chats', () => {
      setup({ chats: [], paging: loading })
      const status = screen.getByRole('status')
      expect(status).toHaveAttribute('aria-busy', 'true')
      expect(status).toHaveTextContent('Loading recent chats…')
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      expect(screen.queryByText('No recent chats yet.')).not.toBeInTheDocument()
    })

    it('takes the host’s words for the screen reader', () => {
      setup({ chats: [], paging: { ...loading, loadingLabel: 'Cargando chats…' } })
      expect(screen.getByRole('status')).toHaveTextContent('Cargando chats…')
    })

    it('needs no way to load more to show them', () => {
      setup({ chats: [], paging: { loading: true } })
      expect(screen.getByRole('status')).toHaveTextContent('Loading recent chats…')
    })

    it('gives way to the chats when they arrive', () => {
      const { rerender } = setup({ chats: [], paging: loading })
      rerender(
        <RecentChatsPanel
          chats={CHATS}
          activeId="a"
          onSelect={() => {}}
          paging={{ ...loading, loading: false }}
        />,
      )
      expect(screen.queryByText('Loading recent chats…')).not.toBeInTheDocument()
      expect(screen.getAllByRole('button', { name: /Renewal terms|Vendor audit/ })).toHaveLength(2)
    })

    it('is not a failure that is retrying: the error shows, not the placeholders', () => {
      setup({ chats: [], paging: { ...loading, error: true } })
      expect(screen.queryByText('Loading recent chats…')).not.toBeInTheDocument()
      expect(screen.getByRole('alert')).toHaveTextContent('Could not load more.')
    })
  })

  describe('paging', () => {
    it('has no tail unless it can load more', () => {
      setup({ paging: { hasMore: true } })
      expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
      expect(screen.queryByText('You have reached the end.')).not.toBeInTheDocument()
    })

    it('offers a button for more, which asks for the next page', async () => {
      const onLoadMore = vi.fn()
      setup({ paging: { hasMore: true, onLoadMore, auto: false } })
      await userEvent.click(screen.getByRole('button', { name: 'Load more' }))
      expect(onLoadMore).toHaveBeenCalledOnce()
    })

    it('keeps the chats listed while the next page is in flight, and ignores the button', async () => {
      const onLoadMore = vi.fn()
      setup({ paging: { hasMore: true, loading: true, onLoadMore } })
      expect(screen.getByText('Renewal terms')).toBeInTheDocument()
      const button = screen.getByRole('button', { name: 'Loading more…' })
      expect(button).toHaveAttribute('aria-disabled', 'true')
      await userEvent.click(button)
      expect(onLoadMore).not.toHaveBeenCalled()
      expect(screen.getByRole('status')).toHaveTextContent('Loading more…')
    })

    it('says a page failed and offers Retry, keeping the chats it has', async () => {
      const onLoadMore = vi.fn()
      setup({ paging: { hasMore: true, error: true, onLoadMore } })
      expect(screen.getByRole('alert')).toHaveTextContent('Could not load more.')
      expect(screen.getByText('Renewal terms')).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
      expect(onLoadMore).toHaveBeenCalledOnce()
    })

    it('says the history has ended, and stops offering more', () => {
      setup({ paging: { hasMore: false, onLoadMore: () => {} } })
      expect(screen.getByText('You have reached the end.')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
    })

    it('takes translated labels for the tail', () => {
      setup({
        paging: {
          hasMore: true,
          auto: false,
          onLoadMore: () => {},
          labels: { loadMore: 'Mostrar más' },
        },
      })
      expect(screen.getByRole('button', { name: 'Mostrar más' })).toBeInTheDocument()
    })

    it('adds the one button to the chat rows, and nothing else', () => {
      setup({ paging: { hasMore: true, onLoadMore: () => {}, auto: false } })
      expect(screen.getAllByRole('button')).toHaveLength(CHATS.length + 1)
    })
  })

  describe('scrolling to the end', () => {
    it('asks for the next page when the tail comes into view', () => {
      const tail = watchTail()
      const onLoadMore = vi.fn()
      setup({ paging: { hasMore: true, onLoadMore } })
      expect(onLoadMore).not.toHaveBeenCalled()
      tail.reachTheEnd()
      expect(onLoadMore).toHaveBeenCalledOnce()
    })

    it('does not ask while a page is in flight, or after a failure', () => {
      const tail = watchTail()
      const onLoadMore = vi.fn()
      const { rerender } = setup({ paging: { hasMore: true, loading: true, onLoadMore } })
      tail.reachTheEnd()
      rerender(
        <RecentChatsPanel
          chats={CHATS}
          activeId="a"
          onSelect={() => {}}
          paging={{ hasMore: true, error: true, onLoadMore }}
        />,
      )
      tail.reachTheEnd()
      expect(onLoadMore).not.toHaveBeenCalled()
    })

    it('does not watch the end at all when auto is off', () => {
      const tail = watchTail()
      const onLoadMore = vi.fn()
      setup({ paging: { hasMore: true, onLoadMore, auto: false } })
      tail.reachTheEnd()
      expect(tail.created).toBe(0)
      expect(onLoadMore).not.toHaveBeenCalled()
    })

    it('does not watch for more once the history has ended', () => {
      const tail = watchTail()
      setup({ paging: { hasMore: false, onLoadMore: () => {} } })
      expect(tail.created).toBe(0)
    })
  })
})
