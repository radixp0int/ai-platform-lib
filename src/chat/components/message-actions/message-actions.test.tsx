import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MessageActions } from './message-actions'

describe('MessageActions', () => {
  it('holds the controls it is given, in a row', () => {
    const { container } = render(
      <MessageActions>
        <button type="button">Copy</button>
        <button type="button">Retry</button>
      </MessageActions>,
    )
    expect(screen.getAllByRole('button')).toHaveLength(2)
    expect(container.firstElementChild).toHaveClass('flex', 'items-center')
  })

  it('is always visible unless it is told to reveal on hover', () => {
    const { container, rerender } = render(<MessageActions>x</MessageActions>)
    expect(container.firstElementChild).not.toHaveClass('ui-message-actions')
    rerender(<MessageActions reveal>x</MessageActions>)
    expect(container.firstElementChild).toHaveClass('ui-message-actions')
  })

  it('takes a class', () => {
    const { container } = render(<MessageActions className="mine">x</MessageActions>)
    expect(container.firstElementChild).toHaveClass('mine')
  })
})
