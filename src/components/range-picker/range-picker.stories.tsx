import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ComponentProps } from 'react'
import { fn } from 'storybook/test'
import { RangePicker } from './range-picker'

/** Owns the picked preset and the custom range, as a page would. */
function Picked(props: ComponentProps<typeof RangePicker>) {
  const [value, setValue] = useState(props.value)
  const [range, setRange] = useState(props.range)
  return (
    <RangePicker
      {...props}
      value={value}
      range={range}
      onValueChange={(next) => {
        setValue(next)
        props.onValueChange(next)
      }}
      onRangeChange={(next) => {
        setRange(next)
        setValue('custom')
        props.onRangeChange(next)
      }}
    />
  )
}

const meta = {
  title: 'Components/Range picker',
  component: RangePicker,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="flex min-h-[26rem] items-start justify-end p-6">
        <Story />
      </div>
    ),
  ],
  args: {
    label: 'Date range',
    options: [
      { value: '14d', label: '14 days' },
      { value: '7d', label: '7 days' },
      { value: 'today', label: 'Today' },
    ],
    value: '14d',
    range: { from: '2026-11-02', to: '2026-11-15' },
    min: '2026-10-26',
    max: '2026-11-29',
    hint: 'Back to Oct 26',
    onValueChange: fn(),
    onRangeChange: fn(),
  },
  render: (args) => <Picked {...args} />,
  parameters: {
    docs: {
      description: {
        component:
          'Preset date ranges with a custom one picked in a popover. A custom range is reported only once it is whole, in order and inside `min` and `max`; `validate` adds the host’s own rule. `fields="pair"` gives each end its own field.',
      },
    },
  },
} satisfies Meta<typeof RangePicker>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A custom range picked: its button says which days. */
export const Custom: Story = { args: { value: 'custom' } }

/** From and To in fields of their own. */
export const SeparateFields: Story = {
  args: {
    label: 'When',
    options: [
      { value: 'any', label: 'Any time' },
      { value: 'today', label: 'Today' },
      { value: 'week', label: 'This week' },
    ],
    value: 'any',
    fields: 'pair',
    width: 320,
  },
}

/** The host's own rule, here at least a week. */
export const WithARule: Story = {
  args: {
    validate: ({ from, to }) =>
      (Date.parse(to) - Date.parse(from)) / 86_400_000 < 6
        ? 'Pick at least seven days.'
        : undefined,
  },
}
