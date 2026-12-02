import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import { ThinkingBlock } from './thinking-block'

describe('ThinkingBlock', () => {
  it('says it is thinking while it is, with a caret after the text', () => {
    render(<ThinkingBlock text="Weighing the options" active />)
    expect(screen.getByText('Thinking…')).toBeInTheDocument()
    expect(screen.getByText('▍')).toBeInTheDocument()
  })

  it('says how long it thought once it has finished', () => {
    render(<ThinkingBlock text="Done" active={false} durationSec={7} />)
    expect(screen.getByText('Thought for 7s')).toBeInTheDocument()
    expect(screen.queryByText('▍')).not.toBeInTheDocument()
  })

  it('says reasoning is paused, rather than inventing a time, when it has no duration', () => {
    render(<ThinkingBlock text="Calling a tool" active={false} />)
    expect(screen.getByText('Reasoning paused')).toBeInTheDocument()
  })

  it('shows its text only when opened', async () => {
    render(<ThinkingBlock text="Weighing the options" active={false} durationSec={2} />)
    const toggle = screen.getByRole('button')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Weighing the options').closest('[class*="grid-rows"]')).toHaveClass(
      'grid-rows-[0fr]',
    )
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Weighing the options').closest('[class*="grid-rows"]')).toHaveClass(
      'grid-rows-[1fr]',
    )
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('tightens in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <ThinkingBlock text="x" active={false} durationSec={1} />
      </UiSizeProvider>,
    )
    expect(screen.getByRole('button')).toHaveClass('text-xs')
  })
})
