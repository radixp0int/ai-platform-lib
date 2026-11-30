import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { Button } from '../button'
import { Toast } from './toast'
import type { ToastProps } from './types'
import { useToast } from './use-toast'

const meta = {
  title: 'Primitives/Toast',
  component: Toast,
  tags: ['autodocs'],
  args: { children: 'Sync started for Pricing sheets API' },
  decorators: [
    // The transform keeps a `corner` toast inside its story on the Docs page.
    (Story) => (
      <div className="relative h-40 [transform:translateZ(0)]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Toast>

export default meta
type Story = StoryObj<typeof meta>

/** The default: a quiet card in the corner. */
export const Playground: Story = {}

/** At the foot of a list, with a way to take the change back. */
export const WithUndo: Story = {
  args: {
    children: 'Chat deleted',
    placement: 'bottom',
    action: { label: 'Undo', onClick: fn() },
  },
}

/** The corner card takes an action too; the rest of it lets clicks through. */
export const CornerWithAction: Story = {
  args: { children: 'Source removed', action: { label: 'Undo', onClick: fn() } },
}

function Sender({ placement }: Pick<ToastProps, 'placement'>) {
  const { message, show } = useToast(1500)
  return (
    <>
      <Button size="sm" onClick={() => show('Downloaded sources.csv · 14 rows')}>
        Download
      </Button>
      <Toast placement={placement}>{message}</Toast>
    </>
  )
}

/** `useToast` shows a message, then takes it away. */
export const FromAButton: Story = { render: () => <Sender /> }

/** The bottom live region is also present before the first message. */
export const FromABottomButton: Story = { render: () => <Sender placement="bottom" /> }
