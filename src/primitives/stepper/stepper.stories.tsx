import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../button'
import { Stepper } from './stepper'
const meta = { title: 'Primitives/Stepper', component: Stepper, tags: ['autodocs'] } satisfies Meta<
  typeof Stepper
>
export default meta
type Story = StoryObj<typeof meta>
const STEPS = ['Source', 'Connect', 'Schedule', 'Review']
export const Default: Story = {
  args: { steps: STEPS, current: 1 },
}

export const FirstStep: Story = { args: { steps: STEPS, current: 0 } }

export const LastStep: Story = { args: { steps: STEPS, current: STEPS.length - 1 } }

/** A strip of equal cells, for the top edge of a card. */
export const Horizontal: Story = {
  args: { steps: STEPS, current: 2, orientation: 'horizontal' },
  decorators: [
    (Story) => (
      <div className="overflow-hidden rounded-dialog border border-line bg-tint/3">
        <Story />
      </div>
    ),
  ],
}

/** A finished step can say what was chosen in it. */
export const WithSummaries: Story = {
  args: {
    steps: [
      { label: 'Source', summary: 'Support articles' },
      { label: 'Connect', summary: 'support.example.com' },
      { label: 'Schedule' },
      { label: 'Review' },
    ],
    current: 2,
  },
}

/** With `onSelect` the steps are buttons. Here any step but the one in view can be picked. */
export const Clickable: Story = {
  args: { steps: STEPS, current: 2 },
  render: function ClickableStory({ steps, orientation }) {
    const [current, setCurrent] = useState(2)
    return (
      <Stepper steps={steps} current={current} orientation={orientation} onSelect={setCurrent} />
    )
  },
}

/** Only steps the person has already reached can be picked. */
export const ReachedStepsOnly: Story = {
  args: { steps: STEPS, current: 1, orientation: 'horizontal' },
  render: function ReachedStepsOnlyStory({ steps, orientation }) {
    const [current, setCurrent] = useState(1)
    return (
      <Stepper
        steps={steps}
        current={current}
        orientation={orientation}
        onSelect={setCurrent}
        canSelect={(index) => index <= 2 && index !== current}
      />
    )
  },
}

/** The host owns the position; the stepper only shows it. */
export const DrivenByAFlow: Story = {
  args: { steps: STEPS, current: 0 },
  render: function DrivenByAFlowStory({ steps }) {
    const [current, setCurrent] = useState(0)
    return (
      <div className="flex gap-12 max-lg:flex-col max-lg:gap-6">
        <Stepper steps={steps} current={current} />
        <div className="flex flex-col items-start gap-4">
          <h2 className="text-2xl text-ink-strong">{String(steps[current])}</h2>
          <div className="flex gap-2">
            <Button disabled={current === 0} onClick={() => setCurrent(current - 1)}>
              Go back
            </Button>
            <Button
              variant="primary"
              disabled={current === steps.length - 1}
              onClick={() => setCurrent(current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    )
  },
}

/** On the foot of a dark band the steps are bars: green once finished, white for the one in view, dim after. */
export const Band: Story = {
  args: {
    steps: [
      { label: 'Source', summary: 'Support articles' },
      { label: 'Connect', summary: 'support.example.com' },
      { label: 'Schedule' },
      { label: 'Review' },
    ],
    current: 2,
    orientation: 'band',
  },
  decorators: [
    (Story) => (
      <div className="bg-brand-900 p-8 text-white dark:bg-panel-solid">
        <Story />
      </div>
    ),
  ],
}

/** A step marked `error` turns red, here the Review step after a failed save. */
export const BandFailed: Story = {
  args: {
    steps: [
      { label: 'Source', summary: 'Support articles' },
      { label: 'Connect', summary: 'support.example.com' },
      { label: 'Schedule', summary: 'Daily' },
      { label: 'Review', error: true },
    ],
    current: 3,
    orientation: 'band',
  },
  decorators: Band.decorators,
}

/** `error` works in the strip and the rail too: the marker and the name turn red. */
export const Failed: Story = {
  args: {
    steps: [{ label: 'Source' }, { label: 'Connect' }, { label: 'Review', error: true }],
    current: 2,
    orientation: 'horizontal',
  },
}
