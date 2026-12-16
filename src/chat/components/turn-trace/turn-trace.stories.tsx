import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { traces } from '../../fixtures/chat'
import type { TurnTrace } from '../../engine/types'
import { TurnTraceFailure, TurnTraceHandle, TurnTracePanel } from './turn-trace'
import type { TurnTraceLabels } from './types'

function Trace({ trace, labels }: { trace: TurnTrace; labels?: Partial<TurnTraceLabels> }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="flex max-w-xl flex-col gap-2">
      <div className="flex justify-end">
        <TurnTraceHandle
          trace={trace}
          open={open}
          onToggle={() => setOpen((o) => !o)}
          labels={labels}
        />
      </div>
      <TurnTracePanel trace={trace} open={open} labels={labels} />
    </div>
  )
}

const meta = {
  title: 'Chat/Components/TurnTrace',
  component: TurnTracePanel,
  tags: ['autodocs'],
  args: { trace: traces.ok, open: true },
  parameters: {
    docs: {
      description: {
        component:
          'What a turn did and how long it took. The handle is the `2.4s` at the right of the action row; the panel is the timeline, columns headed Start / Step / Took. `status` is the outcome a single error flag can’t express: `recovered` answered anyway, `stopped` was the reader’s own doing, only `failed` has no answer.',
      },
    },
  },
} satisfies Meta<typeof TurnTracePanel>

export default meta
type Story = StoryObj<typeof meta>

export const Ok: Story = { render: () => <Trace trace={traces.ok} /> }

/** A fault on the timeline, but the answer arrived. */
export const Recovered: Story = { render: () => <Trace trace={traces.recovered} /> }

export const Stopped: Story = { render: () => <Trace trace={traces.stopped} /> }

/** The failed turn's whole body: frayed rail, verdict, Retry. */
export const Failure: Story = {
  render: () => (
    <div className="max-w-xl">
      <TurnTraceFailure
        reason="The connection to the model was lost."
        trace={traces.failed}
        onRetry={fn()}
      />
    </div>
  ),
}

/** Died before it started — no timeline is drawn. */
export const FailureBeforeStart: Story = {
  render: () => (
    <div className="max-w-xl">
      <TurnTraceFailure reason="The assistant is unavailable right now." onRetry={fn()} />
    </div>
  ),
}

/**
 * `labels`: the headline for each outcome (`answered`, `stoppedAfter`, `failedAfter`), the
 * handle's `recovered`, the `recoveredNote`, `tokens`, and on a failure `couldNotAnswer` and
 * `retry`. Those that take a time are handed it already written: `4.2s`.
 */
export const CustomWording: Story = {
  render: () => (
    <Trace
      trace={traces.recovered}
      labels={{
        answered: (time) => `Done in ${time}`,
        recovered: (time) => `${time}, after a hiccup`,
        recoveredNote: 'It got there in the end.',
        tokens: (count) => `${count} tokens used`,
      }}
    />
  ),
}

export const FailureCustomWording: Story = {
  render: () => (
    <div className="max-w-xl">
      <TurnTraceFailure
        reason="The connection to the model was lost."
        trace={traces.failed}
        onRetry={fn()}
        labels={{ couldNotAnswer: 'No answer this time.', retry: 'Try again' }}
      />
    </div>
  ),
}
