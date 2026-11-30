import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { LoadError } from './load-error'

const meta = {
  title: 'Components/Load error',
  component: LoadError,
  tags: ['autodocs'],
  args: {
    title: 'This run couldn’t be loaded',
    children: 'The workflow service didn’t answer. Runs already going carry on.',
    onRetry: fn(),
    back: { label: 'Back to Workflows', href: '#workflows' },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Something that couldn’t be fetched, with a way to try again and a way back. Say what failed and what carries on regardless.',
      },
    },
  },
} satisfies Meta<typeof LoadError>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Nowhere to go back to: retry is all there is. */
export const RetryOnly: Story = { args: { back: undefined } }

/** Framed as a card on the page. */
export const AsACard: Story = {
  args: {
    className: 'm-6 rounded-surface border border-line bg-panel-solid px-8 py-12',
    retryLabel: 'Reload',
  },
}
