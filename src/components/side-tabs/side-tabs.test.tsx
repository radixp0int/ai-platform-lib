import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SideTabPanel, SideTabRail } from './side-tabs'
import type { SideTab } from './types'

const TABS: SideTab[] = [
  { id: 'filters', label: 'Filters', icon: <i>F</i>, badge: 3 },
  { id: 'sort', label: 'Sort', icon: <i>S</i> },
]

describe('SideTabRail', () => {
  it('has a tab for each entry, and says the count that is drawn', () => {
    render(<SideTabRail tabs={TABS} activeId={null} onSelect={vi.fn()} />)
    expect(screen.getAllByRole('tab')).toHaveLength(2)
    expect(screen.getByRole('tab', { name: 'Filters, 3' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Sort' })).toBeInTheDocument()
  })

  it('marks the open tab, and gives the first a place in the tab order while none is open', () => {
    const { rerender } = render(<SideTabRail tabs={TABS} activeId={null} onSelect={vi.fn()} />)
    expect(screen.getByRole('tab', { name: 'Filters, 3' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tab', { name: 'Sort' })).not.toHaveAttribute('aria-selected', 'true')
    rerender(<SideTabRail tabs={TABS} activeId="sort" onSelect={vi.fn()} />)
    expect(screen.getByRole('tab', { name: 'Sort' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Sort' })).toHaveClass('bg-chip')
    expect(screen.getByRole('tab', { name: 'Filters, 3' })).toHaveClass('text-ink-soft')
  })

  it('opens a tab on a click, and closes it on a second', async () => {
    const onSelect = vi.fn()
    const { rerender } = render(<SideTabRail tabs={TABS} activeId={null} onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('tab', { name: 'Sort' }))
    expect(onSelect).toHaveBeenLastCalledWith('sort')
    rerender(<SideTabRail tabs={TABS} activeId="sort" onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('tab', { name: 'Sort' }))
    expect(onSelect).toHaveBeenLastCalledWith(null)
  })
})

describe('SideTabPanel', () => {
  it('has a title, a body and a close button named for the title', async () => {
    const onClose = vi.fn()
    render(
      <SideTabPanel title="Filters" onClose={onClose}>
        <p>Body</p>
      </SideTabPanel>,
    )
    expect(screen.getByText('Filters')).toBeInTheDocument()
    expect(screen.getByText('Body').parentElement).toHaveClass('overflow-y-auto')
    await userEvent.click(screen.getByRole('button', { name: 'Close filters' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('can fill, take its own close label and a class', () => {
    render(
      <SideTabPanel title="Filters" onClose={vi.fn()} fill closeLabel="Done" className="extra">
        <p>Body</p>
      </SideTabPanel>,
    )
    const body = screen.getByText('Body').parentElement!
    expect(body).toHaveClass('flex', 'extra')
    expect(body).not.toHaveClass('overflow-y-auto')
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument()
  })
})
