import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MenuAction } from './menu-action'

describe('MenuAction', () => {
  it('is a button with a glyph and a label, and the label as its tooltip', () => {
    render(<MenuAction icon={<svg data-testid="icon" />} label="Search chat" collapsed={false} />)
    const button = screen.getByRole('button', { name: 'Search chat' })
    expect(button).toHaveAttribute('title', 'Search chat')
    expect(screen.getByTestId('icon')).toBeInTheDocument()
  })

  it('shows its label at every width when expanded, and only the glyph on a wide screen when collapsed', () => {
    const { rerender } = render(<MenuAction icon={<svg />} label="Search chat" collapsed={false} />)
    expect(screen.getByText('Search chat')).not.toHaveClass('lg:hidden')
    rerender(<MenuAction icon={<svg />} label="Search chat" collapsed />)
    expect(screen.getByText('Search chat')).toHaveClass('lg:hidden')
    expect(screen.getByRole('button')).toHaveClass('lg:justify-center')
  })
})
