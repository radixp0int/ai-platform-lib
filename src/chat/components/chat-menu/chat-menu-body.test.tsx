import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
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
})
