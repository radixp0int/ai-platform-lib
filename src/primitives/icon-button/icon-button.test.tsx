import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { IconButton } from './icon-button'

describe('IconButton', () => {
  it('is a 36px round button that submits nothing', () => {
    render(<IconButton aria-label="Close">×</IconButton>)
    const button = screen.getByRole('button', { name: 'Close' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveClass('size-9', 'rounded-full')
  })

  it.each([
    ['sm', 'size-8'],
    ['md', 'size-9'],
    ['lg', 'size-11'],
  ] as const)('is %s: a box of %s', (size, cls) => {
    render(
      <IconButton aria-label="Close" size={size}>
        ×
      </IconButton>,
    )
    expect(screen.getByRole('button')).toHaveClass(cls)
  })

  it('is the ghost by default, and white on a solid colour when inverse', () => {
    const { rerender } = render(<IconButton aria-label="Close">×</IconButton>)
    expect(screen.getByRole('button')).toHaveClass('text-ink-soft')
    expect(screen.getByRole('button')).not.toHaveClass('text-white')
    rerender(
      <IconButton aria-label="Close" inverse>
        ×
      </IconButton>,
    )
    expect(screen.getByRole('button')).toHaveClass('text-white', 'dark:text-ink-soft')
    expect(screen.getByRole('button')).not.toHaveClass('text-ink-soft')
  })

  it('can be rounded instead of a circle', () => {
    render(
      <IconButton aria-label="Close" shape="rounded">
        ×
      </IconButton>,
    )
    expect(screen.getByRole('button')).toHaveClass('rounded-control')
  })

  it('tints when active', () => {
    const { rerender } = render(<IconButton aria-label="Like">♥</IconButton>)
    expect(screen.getByRole('button').className).not.toContain('text-accent ')
    rerender(
      <IconButton aria-label="Like" active>
        ♥
      </IconButton>,
    )
    expect(screen.getByRole('button')).toHaveClass('text-accent')
  })

  it('takes a type, a class and a click', async () => {
    const onClick = vi.fn()
    render(
      <IconButton aria-label="Send" type="submit" className="mine" onClick={onClick}>
        →
      </IconButton>,
    )
    const button = screen.getByRole('button')
    expect(button).toHaveAttribute('type', 'submit')
    expect(button).toHaveClass('mine')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does nothing when disabled', async () => {
    const onClick = vi.fn()
    render(
      <IconButton aria-label="Send" disabled onClick={onClick}>
        →
      </IconButton>,
    )
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })
})
