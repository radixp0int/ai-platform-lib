import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import type { TurnStep, TurnTrace } from '../../engine/types'
import { TurnTraceFailure, TurnTraceHandle, TurnTracePanel } from './turn-trace'

const trace = (extra: Partial<TurnTrace> = {}): TurnTrace => ({
  status: 'ok',
  startedAt: 0,
  ms: 4200,
  steps: [],
  ...extra,
})
const steps: TurnStep[] = [
  { id: 'think', label: 'Reasoning', kind: 'thinking', at: 0, ms: 1200 },
  { id: 'tool', label: 'search_docs', kind: 'tool', at: 1200, ms: 800 },
  { id: 'answer', label: 'Answering', kind: 'content', at: 2000 },
]

describe('TurnTraceHandle', () => {
  it('shows how long the turn took, in seconds, and opens the details', async () => {
    const onToggle = vi.fn()
    render(<TurnTraceHandle trace={trace()} open={false} onToggle={onToggle} />)
    const button = screen.getByRole('button', { name: '4.2s' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(button)
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('says “recovered” only for a turn that recovered', () => {
    const { rerender } = render(
      <TurnTraceHandle trace={trace({ status: 'recovered' })} open onToggle={() => {}} />,
    )
    expect(screen.getByRole('button')).toHaveTextContent('4.2s · recovered')
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true')
    rerender(
      <TurnTraceHandle trace={trace({ status: 'stopped' })} open={false} onToggle={() => {}} />,
    )
    expect(screen.getByRole('button')).toHaveTextContent(/^4\.2s$/)
  })

  it('shows nothing until the turn has finished timing itself', () => {
    const { container } = render(
      <TurnTraceHandle trace={trace({ ms: undefined })} open={false} onToggle={() => {}} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('tightens in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <TurnTraceHandle trace={trace()} open={false} onToggle={() => {}} />
      </UiSizeProvider>,
    )
    expect(screen.getByRole('button')).toHaveClass('text-label')
  })
})

describe('TurnTracePanel', () => {
  it('says how long the answer took, with the model and tokens when it knows them', () => {
    render(<TurnTracePanel trace={trace({ model: 'atlas-1', tokens: 1234 })} open />)
    expect(screen.getByText('Answered in 4.2s')).toBeInTheDocument()
    expect(screen.getByText(/atlas-1 · 1,234 tokens/)).toBeInTheDocument()
  })

  it('says only what it has', () => {
    const { rerender, container } = render(
      <TurnTracePanel trace={trace({ model: 'atlas-1' })} open />,
    )
    expect(container).toHaveTextContent('atlas-1')
    expect(container).not.toHaveTextContent('tokens')
    rerender(<TurnTracePanel trace={trace({ tokens: 9 })} open />)
    expect(container).toHaveTextContent('9 tokens')
    rerender(<TurnTracePanel trace={trace()} open />)
    expect(container).not.toHaveTextContent('·')
  })

  it('words the headline for a failed or stopped turn too, and reassures about a recovered one', () => {
    const { rerender } = render(<TurnTracePanel trace={trace({ status: 'failed' })} open />)
    expect(screen.getByText('Failed after 4.2s')).toBeInTheDocument()
    rerender(<TurnTracePanel trace={trace({ status: 'stopped' })} open />)
    expect(screen.getByText('Stopped after 4.2s')).toBeInTheDocument()
    rerender(<TurnTracePanel trace={trace({ status: 'recovered' })} open />)
    expect(screen.getByText('The answer is complete.')).toBeInTheDocument()
    rerender(<TurnTracePanel trace={trace()} open />)
    expect(screen.queryByText('The answer is complete.')).not.toBeInTheDocument()
  })

  it('takes zero for a time it was never given', () => {
    render(<TurnTracePanel trace={trace({ ms: undefined })} open />)
    expect(screen.getByText('Answered in 0.0s')).toBeInTheDocument()
  })

  it('opens and shuts on its own state, and tightens in the compact size', () => {
    const { container, rerender } = render(<TurnTracePanel trace={trace()} open={false} />)
    expect(container.firstElementChild).toHaveClass('grid-rows-[0fr]')
    rerender(
      <UiSizeProvider value="compact">
        <TurnTracePanel trace={trace()} open />
      </UiSizeProvider>,
    )
    expect(container.firstElementChild).toHaveClass('grid-rows-[1fr]')
    expect(screen.getByText('Answered in 4.2s').parentElement).toHaveClass('text-label')
  })

  it('lists the steps as a timeline, with a header over it', () => {
    render(<TurnTracePanel trace={trace({ steps })} open />)
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('Start')).toBeInTheDocument()
    expect(screen.getByText('Took')).toBeInTheDocument()
    expect(screen.getByText('search_docs')).toBeInTheDocument()
    expect(screen.getAllByText(/Started at/)).toHaveLength(3)
    expect(screen.getAllByText(/, took/)).toHaveLength(2)
  })

  it('gives a single step no header, and no timeline for none', () => {
    const { rerender } = render(<TurnTracePanel trace={trace({ steps: steps.slice(0, 1) })} open />)
    expect(screen.queryByText('Start')).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    rerender(<TurnTracePanel trace={trace()} open />)
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('writes the times in seconds, one decimal', () => {
    render(<TurnTracePanel trace={trace({ steps })} open />)
    expect(screen.getAllByText('1.2s', { selector: 'span.font-mono' }).length).toBeGreaterThan(0)
    expect(screen.getAllByText('0.8s', { selector: 'span.font-mono' })).toHaveLength(1)
  })
})

describe('TurnTracePanel faults', () => {
  const fault = (extra: object = {}): TurnStep => ({
    id: 'f',
    label: 'Fault',
    kind: 'fault',
    at: 500,
    fault: { message: 'Upstream timed out', ...extra },
  })

  it('shows a fault’s message in the danger ink, with where it came from', () => {
    render(<TurnTracePanel trace={trace({ steps: [fault({ source: 'retrieval' })] })} open />)
    const row = screen.getByRole('listitem')
    expect(row).toHaveClass('text-danger-fg-soft')
    expect(row).toHaveTextContent('retrieval: Upstream timed out')
    expect(screen.queryByText(/, took/)).not.toBeInTheDocument()
  })

  it('has no source when it has none, and says how many times only above one', () => {
    const { rerender } = render(
      <TurnTracePanel trace={trace({ steps: [fault({ count: 1 })] })} open />,
    )
    expect(screen.getByRole('listitem')).not.toHaveTextContent('×')
    rerender(<TurnTracePanel trace={trace({ steps: [fault({ count: 3 })] })} open />)
    expect(screen.getByRole('listitem')).toHaveTextContent('Upstream timed out ×3')
  })

  it('puts a dash where a fault has no time to give', () => {
    render(<TurnTracePanel trace={trace({ steps: [{ ...fault(), at: undefined }] })} open />)
    expect(screen.getByRole('listitem')).toHaveTextContent('—')
  })

  it('opens a fault’s payload as JSON, and shuts it again', async () => {
    render(<TurnTracePanel trace={trace({ steps: [fault({ detail: { status: 504 } })] })} open />)
    const row = screen.getByRole('button')
    expect(row).toHaveAttribute('aria-expanded', 'false')
    expect(document.querySelector('pre')).toBeNull()
    await userEvent.click(row)
    expect(row).toHaveAttribute('aria-expanded', 'true')
    expect(document.querySelector('pre')).toHaveTextContent('"status": 504')
    await userEvent.click(row)
    expect(document.querySelector('pre')).toBeNull()
  })

  it('has no button for a fault with no payload', () => {
    render(<TurnTracePanel trace={trace({ steps: [fault()] })} open />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('TurnTraceFailure', () => {
  it('says the turn stopped before answering, and why, as an alert', () => {
    render(<TurnTraceFailure reason="The connection dropped." />)
    expect(screen.getByRole('alert')).toHaveTextContent('Stopped before answering.')
    expect(screen.getByRole('alert')).toHaveTextContent('The connection dropped.')
  })

  it('draws what the turn managed before it died, with the rail frayed at the end', () => {
    const { container } = render(
      <TurnTraceFailure reason="x" trace={trace({ status: 'failed', steps })} />,
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(container.querySelector('.ui-turn-rail__end')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveClass('mt-1.5')
  })

  it('draws no timeline for a turn that never started', () => {
    const { container, rerender } = render(<TurnTraceFailure reason="x" />)
    expect(container.querySelector('.ui-turn-rail')).toBeNull()
    expect(screen.getByRole('alert')).not.toHaveClass('mt-1.5')
    rerender(<TurnTraceFailure reason="x" trace={trace({ steps: [] })} />)
    expect(container.querySelector('.ui-turn-rail__end')).toBeNull()
  })

  it('offers Retry only when it can, and holds it while another turn runs', async () => {
    const onRetry = vi.fn()
    const { rerender } = render(<TurnTraceFailure reason="x" />)
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
    rerender(<TurnTraceFailure reason="x" onRetry={onRetry} />)
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
    rerender(<TurnTraceFailure reason="x" onRetry={onRetry} busy />)
    expect(screen.getByRole('button', { name: 'Retry' })).toBeDisabled()
  })

  it('tightens in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <TurnTraceFailure reason="x" trace={trace({ steps })} onRetry={() => {}} />
      </UiSizeProvider>,
    )
    expect(screen.getByText('Stopped before answering.')).toHaveClass('text-xs')
    expect(screen.getByRole('button', { name: 'Retry' })).toHaveClass('text-xs')
  })
})

describe('TurnTrace, your own words', () => {
  it('says a recovered turn on the handle in your words, and leaves other turns as the time', () => {
    const labels = { recovered: (time: string) => `${time}, with a hiccup` }
    const { rerender } = render(
      <TurnTraceHandle
        trace={trace({ status: 'recovered' })}
        open={false}
        onToggle={() => {}}
        labels={labels}
      />,
    )
    expect(screen.getByRole('button')).toHaveTextContent('4.2s, with a hiccup')
    rerender(<TurnTraceHandle trace={trace()} open={false} onToggle={() => {}} labels={labels} />)
    expect(screen.getByRole('button')).toHaveTextContent(/^4\.2s$/)
  })

  it('says the headline for each outcome from the time', () => {
    const labels = {
      answered: (time: string) => `Done in ${time}`,
      stoppedAfter: (time: string) => `Cut off at ${time}`,
      failedAfter: (time: string) => `Gave up after ${time}`,
    }
    const { rerender } = render(<TurnTracePanel trace={trace()} open labels={labels} />)
    expect(screen.getByText('Done in 4.2s')).toBeInTheDocument()
    rerender(<TurnTracePanel trace={trace({ status: 'stopped' })} open labels={labels} />)
    expect(screen.getByText('Cut off at 4.2s')).toBeInTheDocument()
    rerender(<TurnTracePanel trace={trace({ status: 'failed' })} open labels={labels} />)
    expect(screen.getByText('Gave up after 4.2s')).toBeInTheDocument()
  })

  it('says the note under a recovered turn, and how many tokens, in your words', () => {
    render(
      <TurnTracePanel
        trace={trace({ status: 'recovered', model: 'atlas-1', tokens: 1204 })}
        open
        labels={{
          recoveredNote: 'It got there in the end.',
          tokens: (count) => `${count} tokens used`,
        }}
      />,
    )
    expect(screen.getByText('It got there in the end.')).toBeInTheDocument()
    expect(screen.getByText(/atlas-1 · 1,204 tokens used/)).toBeInTheDocument()
    expect(screen.queryByText('The answer is complete.')).not.toBeInTheDocument()
  })

  it('says the verdict on a turn with no answer, and the button that runs it again', async () => {
    const onRetry = vi.fn()
    render(
      <TurnTraceFailure
        reason="The server is down."
        onRetry={onRetry}
        labels={{ couldNotAnswer: 'No answer this time.', retry: 'Try again' }}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('No answer this time.')
    expect(screen.getByRole('alert')).toHaveTextContent('The server is down.')
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Stopped before answering.')).not.toBeInTheDocument()
  })

  it('keeps the library wording for whatever is left out', () => {
    render(
      <>
        <TurnTracePanel trace={trace()} open labels={{ failedAfter: () => 'x' }} />
        <TurnTraceFailure reason="Down" onRetry={() => {}} labels={{ retry: 'Again' }} />
      </>,
    )
    expect(screen.getByText('Answered in 4.2s')).toBeInTheDocument()
    expect(screen.getByText('Stopped before answering.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Again' })).toBeInTheDocument()
  })
})
