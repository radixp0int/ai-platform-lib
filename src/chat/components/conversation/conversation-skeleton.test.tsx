import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import { ConversationSkeleton } from './conversation-skeleton'

describe('ConversationSkeleton', () => {
  it('announces that the conversation is loading, and is busy while it does', () => {
    render(<ConversationSkeleton />)
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-busy', 'true')
    expect(status).toHaveTextContent('Loading the conversation…')
  })

  it('takes the host’s words', () => {
    render(<ConversationSkeleton label="Opening the invoice chat…" />)
    expect(screen.getByRole('status')).toHaveTextContent('Opening the invoice chat…')
  })

  it('hides its placeholders from assistive technology', () => {
    const { container } = render(<ConversationSkeleton />)
    const hidden = container.querySelectorAll('[aria-hidden="true"]')
    // Two turns, each a question and an answer's worth of lines.
    expect(hidden).toHaveLength(2)
    expect(screen.getByRole('status').textContent).toBe('Loading the conversation…')
  })

  it('takes the class it is given on its outer box', () => {
    render(<ConversationSkeleton className="py-6" />)
    expect(screen.getByRole('status')).toHaveClass('py-6')
  })

  it('is sized down in a compact chat, like the messages it stands for', () => {
    const { container, rerender } = render(<ConversationSkeleton />)
    expect(container.querySelector('.size-7')).toBeInTheDocument()
    rerender(
      <UiSizeProvider value="compact">
        <ConversationSkeleton />
      </UiSizeProvider>,
    )
    expect(container.querySelector('.size-6')).toBeInTheDocument()
    expect(container.querySelector('.size-7')).not.toBeInTheDocument()
  })
})
