import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RecentChatsPanel } from './recent-chats-panel'

const CHATS = [
  { id: 'a', title: 'Renewal terms', snippet: 'Waiting on legal', when: '09:14' },
  { id: 'b', title: 'Vendor audit', snippet: 'Three findings', when: 'Yesterday' },
]

describe('RecentChatsPanel', () => {
  it('lists each chat with its time and a line from it', () => {
    render(<RecentChatsPanel chats={CHATS} activeId="a" onSelect={() => {}} />)
    expect(screen.getByText('Renewal terms')).toBeInTheDocument()
    expect(screen.getByText('Three findings')).toBeInTheDocument()
    expect(screen.getByText('Yesterday')).toBeInTheDocument()
  })

  it('marks the open chat as current', () => {
    render(<RecentChatsPanel chats={CHATS} activeId="b" onSelect={() => {}} />)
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
    render(<RecentChatsPanel chats={CHATS} activeId="a" onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: /Vendor audit/ }))
    expect(onSelect).toHaveBeenCalledWith('b')
  })
})
