import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import type { ToolCall } from '../../engine/types'
import { ToolCallChip } from './tool-call-chip'

const call = (extra: Partial<ToolCall> = {}): ToolCall => ({
  toolCallId: 't1',
  name: 'search_docs',
  status: 'completed',
  ...extra,
})

describe('ToolCallChip', () => {
  it('shows a running call as running, and cannot be opened', async () => {
    render(<ToolCallChip tool={call({ status: 'started', input: { q: 'x' } })} />)
    expect(screen.getByText('Running search_docs…')).toBeInTheDocument()
    const chip = screen.getByRole('button')
    expect(chip).not.toHaveAttribute('aria-expanded')
    await userEvent.click(chip)
    expect(screen.queryByText('Input')).not.toBeInTheDocument()
  })

  it('shows a finished call by its name', () => {
    render(<ToolCallChip tool={call()} />)
    expect(screen.getByText('search_docs')).toBeInTheDocument()
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-expanded')
  })

  it('has nothing to open when there is neither input nor output', async () => {
    render(<ToolCallChip tool={call()} />)
    await userEvent.click(screen.getByRole('button'))
    expect(screen.queryByText('Input')).not.toBeInTheDocument()
  })

  it('opens a finished call to show its input and output as JSON, and closes again', async () => {
    render(<ToolCallChip tool={call({ input: { q: 'renewal' }, output: { hits: 3 } })} />)
    const chip = screen.getByRole('button')
    expect(chip).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(chip)
    expect(chip).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Input')).toBeInTheDocument()
    expect(screen.getByText(/"q": "renewal"/)).toBeInTheDocument()
    expect(screen.getByText('Output')).toBeInTheDocument()
    expect(screen.getByText(/"hits": 3/)).toBeInTheDocument()
    await userEvent.click(chip)
    expect(screen.queryByText('Input')).not.toBeInTheDocument()
  })

  it('shows only the part it has', async () => {
    const { rerender } = render(<ToolCallChip tool={call({ input: { q: 1 } })} />)
    await userEvent.click(screen.getByRole('button'))
    expect(screen.getByText('Input')).toBeInTheDocument()
    expect(screen.queryByText('Output')).not.toBeInTheDocument()
    rerender(<ToolCallChip tool={call({ output: 'done' })} />)
    expect(screen.getByText('Output')).toBeInTheDocument()
    expect(screen.queryByText('Input')).not.toBeInTheDocument()
  })

  it('shows a failed call in red with the reason', () => {
    render(<ToolCallChip tool={call({ status: 'failed', error: 'Timed out' })} />)
    expect(screen.getByRole('button')).toHaveClass('text-danger-fg-soft')
    expect(screen.getByText('Timed out')).toBeInTheDocument()
  })

  it('says nothing more for a failure with no reason', () => {
    const { container } = render(<ToolCallChip tool={call({ status: 'failed' })} />)
    expect(container.querySelector('p')).toBeNull()
  })

  it('tightens in the compact size', async () => {
    render(
      <UiSizeProvider value="compact">
        <ToolCallChip tool={call({ input: { q: 1 } })} />
      </UiSizeProvider>,
    )
    expect(screen.getByRole('button')).toHaveClass('text-xs')
    await userEvent.click(screen.getByRole('button'))
    expect(screen.getByText('Input')).toHaveClass('text-[11px]')
  })
})

describe('ToolCallChip, your own words', () => {
  it('says a running call from its name', () => {
    render(
      <ToolCallChip
        tool={call({ status: 'started' })}
        labels={{ running: (name) => `Looking in ${name}…` }}
      />,
    )
    expect(screen.getByText('Looking in search_docs…')).toBeInTheDocument()
    expect(screen.queryByText(/^Running/)).not.toBeInTheDocument()
  })

  it('names the input and the output when opened', async () => {
    render(
      <ToolCallChip
        tool={call({ input: { q: 'x' }, output: { hits: 2 } })}
        labels={{ input: 'What was asked', output: <b>What came back</b> }}
      />,
    )
    await userEvent.click(screen.getByRole('button'))
    expect(screen.getByText('What was asked')).toBeInTheDocument()
    expect(screen.getByText('What came back')).toBeInTheDocument()
    expect(screen.queryByText('Input')).not.toBeInTheDocument()
    expect(screen.queryByText('Output')).not.toBeInTheDocument()
  })

  it('keeps the library wording for whatever is left out', async () => {
    render(
      <ToolCallChip
        tool={call({ input: { q: 'x' }, output: { hits: 2 } })}
        labels={{ input: 'Asked' }}
      />,
    )
    await userEvent.click(screen.getByRole('button'))
    expect(screen.getByText('Asked')).toBeInTheDocument()
    expect(screen.getByText('Output')).toBeInTheDocument()
  })
})
