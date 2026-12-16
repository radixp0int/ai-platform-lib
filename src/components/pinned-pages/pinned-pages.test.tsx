import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PinnedPages } from './pinned-pages'
import type { PinnedPage } from './types'
import type { NavigateHandler } from '../../primitives/link'
const overview: PinnedPage = {
  id: 'overview',
  label: 'Overview',
  href: '/overview',
  icon: <span>Icon</span>,
  context: 'Workspace',
}
const runs: PinnedPage = { id: 'runs', label: 'Runs', href: '/runs' }

describe('PinnedPages', () => {
  it('pins the current page from an empty manager and dismisses with Escape', () => {
    const onPagesChange = vi.fn()
    render(<PinnedPages pages={[]} current={overview} onPagesChange={onPagesChange} />)
    const trigger = screen.getByRole('button', { name: 'Manage pinned pages, 0 of 3 pinned' })
    fireEvent.click(trigger)
    expect(
      screen.getByText('Nothing pinned yet. Pin the pages you move between most.'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Pin Overview' }))
    expect(onPagesChange).toHaveBeenCalledWith([overview])
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })
  it('keeps the active destination and removes only the selected pin', () => {
    const onPagesChange = vi.fn(),
      onNavigate = vi.fn<NavigateHandler>((_href, event) => event.preventDefault())
    render(
      <PinnedPages
        pages={[overview, runs]}
        activeId="overview"
        current={overview}
        onPagesChange={onPagesChange}
        onNavigate={onNavigate}
      />,
    )
    const link = screen.getByRole('link', { name: /Overview.*Workspace/ })
    expect(link).toHaveAttribute('aria-current', 'page')
    fireEvent.click(link)
    expect(onNavigate).toHaveBeenCalled()
    fireEvent.click(
      screen.getByRole('button', { name: 'This page is pinned. Manage pinned pages' }),
    )
    expect(screen.queryByRole('button', { name: 'Pin Overview' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Unpin Runs' }))
    expect(onPagesChange).toHaveBeenCalledWith([overview])
  })
  it('limits displayed pins and explains why another pin is unavailable', () => {
    const onPagesChange = vi.fn()
    render(
      <PinnedPages
        pages={[overview, runs]}
        current={{ id: 'chat', label: 'Chat', href: '/chat' }}
        max={1}
        onPagesChange={onPagesChange}
      />,
    )
    expect(screen.queryByRole('link', { name: 'Runs' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Manage pinned pages, 1 of 1 pinned' }))
    expect(screen.getByRole('button', { name: 'Pin Chat' })).toBeDisabled()
    expect(screen.getByText('You can pin 1 pages. Unpin one to pin Chat.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Pin Chat' }))
    expect(onPagesChange).not.toHaveBeenCalled()
  })
  it('supports custom wording and an unpinnable current page', () => {
    render(<PinnedPages pages={[]} onPagesChange={vi.fn()} labels={{ title: 'Saved places' }} />)
    fireEvent.click(screen.getByRole('button', { name: /Manage pinned pages/ }))
    expect(screen.getByRole('dialog', { name: 'Saved places' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Pin / })).not.toBeInTheDocument()
  })
  it('lists the pages as links in the manager, so they are reachable where the tabs fold away', () => {
    const onNavigate = vi.fn<NavigateHandler>((_href, event) => event.preventDefault())
    render(
      <PinnedPages
        pages={[overview, runs]}
        activeId="runs"
        onPagesChange={vi.fn()}
        onNavigate={onNavigate}
      />,
    )
    const trigger = screen.getByRole('button', { name: /Manage pinned pages/ })
    fireEvent.click(trigger)
    const manager = screen.getByRole('dialog', { name: 'Pinned pages' })
    const link = within(manager).getByRole('link', { name: 'Runs' })
    expect(link).toHaveAttribute('href', '/runs')
    expect(link).toHaveAttribute('aria-current', 'page')
    fireEvent.click(link)
    expect(onNavigate).toHaveBeenCalledWith('/runs', expect.anything())
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })
})
