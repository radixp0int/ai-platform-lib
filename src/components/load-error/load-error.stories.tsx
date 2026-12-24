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
          'Something that couldn’t be fetched, with a way to try again and a way back. Say what failed and what carries on regardless. `size="page"` is for a content area with nothing else left in it.',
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

/** The whole content area failed: a page heading, larger buttons and the error to hand on. */
export const Page: Story = {
  args: {
    variant: 'page',
    className: 'min-h-140',
    title: 'General error',
    children:
      'This part of the page couldn’t load. The rest of Acme still works, so you can try again or go somewhere else.',
    back: { label: 'Go to Overview', href: '#overview' },
    details:
      'ChunkLoadError: Loading chunk insights-7f3a failed (503)\nRequest req_8f21c4 · 7 Dec, 22:41',
  },
  parameters: { layout: 'fullscreen' },
}

export const PageDark: Story = { ...Page, globals: { mode: 'dark' } }
