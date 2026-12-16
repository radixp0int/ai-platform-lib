import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../../primitives/button'
import { StatusScreen } from './status-screen'

const meta = {
  title: 'Components/StatusScreen',
  component: StatusScreen,
  tags: ['autodocs'],
  args: { title: 'Nothing here yet' },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The one thing a page has to say when it has nothing else to show: a title, a message and what can be done next, centred in the room it is given. `LoadError` at page size and the session screens are built on it.',
      },
    },
  },
} satisfies Meta<typeof StatusScreen>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <StatusScreen
      className="min-h-120"
      title="This page has moved"
      actions={
        <>
          <Button variant="primary" size="lg">
            Go to the new page
          </Button>
          <Button size="lg">Stay here</Button>
        </>
      }
    >
      Runs are now listed under Workflows. Your bookmarks still work.
    </StatusScreen>
  ),
}

/** Something under way: name the line with `progress`. */
export const InProgress: Story = {
  args: {
    className: 'min-h-120',
    announce: 'status',
    title: 'Preparing your export',
    progress: 'Preparing export',
    children: 'This can take a minute for a large tenant.',
  },
}

/** On a card, for a page that is only this message, with the raw error folded away. */
export const Framed: Story = {
  render: () => (
    <StatusScreen
      framed
      className="min-h-140"
      announce="alert"
      title="Export failed"
      details={'ExportError: the file service didn’t answer (504)\nRequest req_3c91ab'}
      actions={
        <Button variant="primary" size="lg" block>
          Try again
        </Button>
      }
      footer="Nothing was changed."
    >
      We couldn’t build the file just now.
    </StatusScreen>
  ),
}

export const FramedDark: Story = { ...Framed, globals: { mode: 'dark' } }
