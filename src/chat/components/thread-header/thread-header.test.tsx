import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ThreadHeader } from './thread-header'

describe('ThreadHeader', () => {
  it('shows the chat’s title as a heading', () => {
    render(<ThreadHeader title="Renewal terms" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Renewal terms' })).toBeInTheDocument()
    // The app's top bar is the page's banner; this is not a second one.
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
  })

  it('shows a line about it and its actions, only when it has them', () => {
    const { rerender } = render(<ThreadHeader title="T" />)
    expect(screen.queryByText('Started Monday')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    rerender(
      <ThreadHeader
        title="T"
        meta="Started Monday"
        actions={<button type="button">Share</button>}
      />,
    )
    expect(screen.getByText('Started Monday')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument()
  })
})
