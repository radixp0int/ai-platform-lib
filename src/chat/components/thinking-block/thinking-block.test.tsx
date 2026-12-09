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

  describe('wording', () => {
    it('keeps the library wording when no labels are given, or only some', () => {
      const { rerender } = render(
        <ThinkingBlock text="x" active labels={{ paused: 'Waiting on a tool' }} />,
      )
      expect(screen.getByRole('button', { name: 'Thinking…' })).toBeInTheDocument()
      rerender(
        <ThinkingBlock text="x" active={false} durationSec={5} labels={{ thinking: 'Working' }} />,
      )
      expect(screen.getByRole('button', { name: 'Thought for 5s' })).toBeInTheDocument()
      rerender(<ThinkingBlock text="x" active={false} labels={{ thinking: 'Working' }} />)
      expect(screen.getByRole('button', { name: 'Reasoning paused' })).toBeInTheDocument()
    })

    it('changes the words while it thinks', () => {
      render(<ThinkingBlock text="x" active labels={{ thinking: 'Working on it…' }} />)
      expect(screen.getByRole('button', { name: 'Working on it…' })).toBeInTheDocument()
      expect(screen.queryByText('Thinking…')).not.toBeInTheDocument()
    })

    it('changes the words once it has finished, given the seconds it took', () => {
      render(
        <ThinkingBlock
          text="x"
          active={false}
          durationSec={7}
          labels={{ thought: (seconds) => `Took ${seconds} seconds` }}
        />,
      )
      expect(screen.getByRole('button', { name: 'Took 7 seconds' })).toBeInTheDocument()
    })

    it('takes plain words for the finished state too, and shows no time with them', () => {
      render(
        <ThinkingBlock text="x" active={false} durationSec={7} labels={{ thought: 'Reasoned' }} />,
      )
      expect(screen.getByRole('button', { name: 'Reasoned' })).toBeInTheDocument()
      expect(screen.queryByText(/7/)).not.toBeInTheDocument()
    })

    it('changes the words while reasoning is paused for a tool call', () => {
      render(<ThinkingBlock text="x" active={false} labels={{ paused: 'Waiting on a tool' }} />)
      expect(screen.getByRole('button', { name: 'Waiting on a tool' })).toBeInTheDocument()
    })

    it('takes a node as the words, not only text', () => {
      render(
        <ThinkingBlock text="x" active={false} labels={{ paused: <em>Paused for a tool</em> }} />,
      )
      expect(screen.getByRole('button', { name: 'Paused for a tool' })).toBeInTheDocument()
    })

    it.each([
      ['thinking', { thinking: '' }, true, undefined, 'Thinking…'],
      ['thinking', { thinking: null }, true, undefined, 'Thinking…'],
      ['thought', { thought: '' }, false, 4, 'Thought for 4s'],
      ['thought', { thought: null }, false, 4, 'Thought for 4s'],
      ['paused', { paused: '' }, false, undefined, 'Reasoning paused'],
      ['paused', { paused: null }, false, undefined, 'Reasoning paused'],
    ] as const)(
      'falls back to the library wording for an empty %s, so the toggle keeps a name',
      (_state, labels, active, durationSec, name) => {
        render(<ThinkingBlock text="x" active={active} durationSec={durationSec} labels={labels} />)
        expect(screen.getByRole('button', { name })).toBeInTheDocument()
      },
    )

    it('leaves the folding and the size as they were', async () => {
      render(
        <UiSizeProvider value="compact">
          <ThinkingBlock text="Weighing it" active={false} labels={{ paused: 'Waiting' }} />
        </UiSizeProvider>,
      )
      const toggle = screen.getByRole('button', { name: 'Waiting' })
      expect(toggle).toHaveClass('text-xs')
      await userEvent.click(toggle)
      expect(toggle).toHaveAttribute('aria-expanded', 'true')
    })
  })
})
