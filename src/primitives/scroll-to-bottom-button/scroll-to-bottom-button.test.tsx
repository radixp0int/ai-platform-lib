import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ScrollToBottomButton } from './scroll-to-bottom-button'

const button = () => screen.getByText(/New messages|Jump/).closest('button')!

describe('ScrollToBottomButton', () => {
  it('shows and can be reached when the reader is away from the bottom', async () => {
    const onClick = vi.fn()
    render(<ScrollToBottomButton visible onClick={onClick} />)
    expect(button()).toHaveAttribute('aria-hidden', 'false')
    expect(button()).toHaveAttribute('tabindex', '0')
    expect(button()).toHaveClass('opacity-100')
    await userEvent.click(screen.getByRole('button', { name: 'New messages' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('hides from the pointer, the keyboard and a screen reader at the bottom', () => {
    render(<ScrollToBottomButton visible={false} onClick={() => {}} />)
    expect(button()).toHaveAttribute('aria-hidden', 'true')
    expect(button()).toHaveAttribute('tabindex', '-1')
    expect(button()).toHaveClass('pointer-events-none', 'opacity-0')
  })

  it('takes another label and a class', () => {
    render(
      <ScrollToBottomButton visible onClick={() => {}} label="Jump to latest" className="mine" />,
    )
    expect(screen.getByRole('button', { name: 'Jump to latest' })).toHaveClass('mine')
  })
})
