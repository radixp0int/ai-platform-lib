import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EmptyState } from './empty-state'

describe('EmptyState', () => {
  it('draws the title, the body and what it is given', () => {
    render(
      <EmptyState title="No chats yet" body="Ask a question to start one.">
        <button type="button">New chat</button>
      </EmptyState>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'No chats yet' })).toBeInTheDocument()
    expect(screen.getByText('Ask a question to start one.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New chat' })).toBeInTheDocument()
  })

  it('leaves out a title or body that is not given', () => {
    render(<EmptyState />)
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    expect(document.querySelector('p')).toBeNull()
  })

  it('styles the title and body as asked, and passes attributes to the box', () => {
    render(
      <EmptyState
        title="Title"
        body="Body"
        titleClassName="t"
        bodyClassName="b"
        data-testid="empty"
      />,
    )
    expect(screen.getByRole('heading')).toHaveClass('t')
    expect(screen.getByText('Body')).toHaveClass('b')
    expect(screen.getByTestId('empty')).toBeInTheDocument()
  })
})
