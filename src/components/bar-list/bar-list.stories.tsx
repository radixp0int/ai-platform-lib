import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { fn } from 'storybook/test'
import { BarList } from './bar-list'
import type { BarListProps, BarRow } from './types'

const TOPICS: BarRow[] = [
  { name: 'Refunds', value: 312 },
  { name: 'Shipping', value: 248 },
  { name: 'Warranties', value: 176 },
  { name: 'Invoices', value: 121 },
  { name: 'Everything else', value: 94, rest: true },
]

const meta = {
  title: 'Components/Bar list',
  component: BarList,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-[30rem] p-6">
        <Story />
      </div>
    ),
  ],
  args: { label: 'Questions by topic', rows: TOPICS },
  parameters: {
    docs: {
      description: {
        component:
          'A ranking: names, bars and values in rows. Bars are scaled to the largest row that is not a `rest` row. With `onSelect` each row is a toggle button, pressed for `selected`.',
      },
    },
  },
} satisfies Meta<typeof BarList>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Values written as the host likes, with a wider name column. */
export const Formatted: Story = {
  args: {
    label: 'Spend by supplier',
    rows: [
      { name: 'Harbor Street Supply Co.', value: 48200 },
      { name: 'Crestview Builders', value: 31750 },
      { name: 'Bayshore Foods', value: 12900 },
    ],
    format: (value) => `$${(value / 1000).toFixed(1)}k`,
    nameWidth: '190px',
  },
}

function Picking(props: BarListProps) {
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <BarList
      {...props}
      selected={selected}
      onSelect={(name) => {
        setSelected((current) => (current === name ? null : name))
        props.onSelect?.(name)
      }}
    />
  )
}

/** Rows as toggle buttons: pressing the pressed one again lets it go. */
export const Selectable: Story = {
  args: { onSelect: fn() },
  render: (args) => <Picking {...args} />,
}

/** No rows: the list's place says so. */
export const Empty: Story = { args: { rows: [] } }
