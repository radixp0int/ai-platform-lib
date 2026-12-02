import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConversationPreview } from './conversation-preview'
const props = () => ({
  title: 'Contract review',
  continueHref: '/chat/1',
  pinned: false,
  onTogglePin: vi.fn(),
  onRename: vi.fn(),
  onDelete: vi.fn(),
})
describe('ConversationPreview', () => {
  it('renames only to nonempty, trimmed titles and resets cancelled drafts', () => {
    const p = props()
    render(<ConversationPreview {...p} />)
    fireEvent.click(screen.getByRole('button', { name: 'Rename' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Chat title' }), {
      target: { value: '  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(p.onRename).not.toHaveBeenCalled()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '  New title  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(p.onRename).toHaveBeenCalledWith('New title')
    fireEvent.click(screen.getByRole('button', { name: 'Rename' }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Discard me' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rename' }))
    expect(screen.getByRole('textbox')).toHaveValue('Contract review')
  })
  it('requires confirmation to delete, and permits keeping or editing the chat instead', () => {
    const p = props()
    render(<ConversationPreview {...p} />)
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Delete “Contract review”?')
    expect(p.onDelete).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rename' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete chat' }))
    expect(p.onDelete).toHaveBeenCalledOnce()
  })
  it('shows context and forwards navigation, sharing, pinning and followups', () => {
    const p = props(),
      onShare = vi.fn(),
      onBack = vi.fn(),
      onFollowup = vi.fn()
    const { rerender } = render(
      <ConversationPreview
        {...p}
        pinned
        tag="Contracts"
        facts={['6 messages']}
        lastAnswer="The agreement is ready."
        sources={['Agreement.pdf']}
        followups={['What changed?']}
        onShare={onShare}
        onBack={onBack}
        onFollowup={onFollowup}
      />,
    )
    expect(screen.getByRole('link', { name: 'Continue the chat' })).toHaveAttribute(
      'href',
      '/chat/1',
    )
    expect(screen.getByText('The agreement is ready.')).toBeInTheDocument()
    expect(screen.getByText('Agreement.pdf')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Unpin' }))
    expect(p.onTogglePin).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Share' }))
    expect(onShare).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'All chats' }))
    expect(onBack).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'What changed?' }))
    expect(onFollowup).toHaveBeenCalledWith('What changed?')
    rerender(<ConversationPreview {...p} followups={['What changed?']} />)
    fireEvent.click(screen.getByRole('button', { name: 'What changed?' }))
    expect(screen.getByRole('button', { name: 'Pin' })).toBeInTheDocument()
  })
})
