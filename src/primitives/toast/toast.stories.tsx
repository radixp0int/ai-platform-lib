import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { useState } from 'react'
import { Button } from '../button'
import { Toast } from './toast'
import type { ToastProps } from './types'
import { useToast } from './use-toast'
import { toast, Toaster } from './index'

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

function NotificationExample({ density = 'normal' }: { density?: 'normal' | 'compact' }) {
  function upload(succeeds: boolean) {
    toast.promise(
      () =>
        new Promise<string>((resolve, reject) => {
          setTimeout(
            () => (succeeds ? resolve('Pricing sheets.pdf') : reject(new Error('Try again.'))),
            1800,
          )
        }),
      {
        loading: 'Uploading document…',
        success: (name) => `${name} uploaded`,
        error: () => ({
          message: 'Upload failed',
          description: 'Check your connection and try again.',
          action: { label: 'Retry', onClick: () => upload(true) },
        }),
      },
    )
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => upload(true)}>
          Upload document
        </Button>
        <Button size="sm" onClick={() => upload(false)}>
          Simulate failure
        </Button>
        <Button
          size="sm"
          onClick={() =>
            toast('Chat deleted', {
              action: { label: 'Undo', onClick: () => toast.success('Chat restored') },
            })
          }
        >
          Delete chat
        </Button>
      </div>
      <Toaster density={density} />
    </>
  )
}

/** Stacked notifications can follow an asynchronous operation or offer an action. */
export const Notifications: Story = { render: () => <NotificationExample /> }

/** The same notification behavior with tighter spacing for compact interfaces. */
export const CompactNotifications: Story = {
  render: () => <NotificationExample density="compact" />,
}

function NotificationOptions() {
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() => toast.success('Success', { description: 'Your document is ready.' })}
        >
          Show timed notification
        </Button>
        <Button
          size="sm"
          onClick={() =>
            toast.error('Upload failed', {
              description: 'The document could not be uploaded. Check your connection.',
              duration: Infinity,
              closeButton: true,
            })
          }
        >
          Show persistent notification
        </Button>
      </div>
      <Toaster duration={4000} visibleToasts={5} gap={12} expand swipeDirections={[]} />
    </>
  )
}

/** Timed and persistent notifications with titles, descriptions, and a five-item visible stack. */
export const NotificationSettings: Story = { render: () => <NotificationOptions /> }

/** A single message is enough for a simple notification. */
export const BasicNotification: Story = {
  render: () => (
    <>
      <Button size="sm" onClick={() => toast('Changes saved')}>
        Show notification
      </Button>
      <Toaster />
    </>
  ),
}

function DetailedErrorExample() {
  return (
    <>
      <Button
        size="sm"
        onClick={() =>
          toast.error('Upload failed', {
            description: (
              <div>
                <p>We could not upload your document.</p>
                <details className="mt-2">
                  <summary className="cursor-pointer font-bold">Show details</summary>
                  <p className="mt-1">
                    The connection timed out. Your document is still available to retry.
                  </p>
                </details>
              </div>
            ),
            duration: Infinity,
            closeButton: true,
            action: { label: 'Retry', onClick: () => toast.success('Upload started again') },
          })
        }
      >
        Show error with details
      </Button>
      <Toaster expand swipeDirections={[]} />
    </>
  )
}

/** A persistent error can contain expandable details and a Retry action. */
export const ErrorWithDetails: Story = { render: () => <DetailedErrorExample /> }

/** Status icons use the same semantic colors and neutral surface as Alert. */
export const StatusColors: Story = {
  render: () => (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() => toast.success('Success', { description: 'The document is ready.' })}
        >
          Success
        </Button>
        <Button
          size="sm"
          onClick={() =>
            toast.warning('Attention needed', { description: 'A source needs review.' })
          }
        >
          Warning
        </Button>
        <Button
          size="sm"
          onClick={() => toast.error('Upload failed', { description: 'Check your connection.' })}
        >
          Error
        </Button>
        <Button
          size="sm"
          onClick={() => toast.info('Update available', { description: 'A new version is ready.' })}
        >
          Information
        </Button>
      </div>
      <Toaster visibleToasts={5} expand duration={Infinity} closeButton />
    </>
  ),
}

function IconAlignmentExample() {
  const [iconAlign, setIconAlign] = useState<'start' | 'center'>('start')
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setIconAlign('start')}>
          Align icon to top
        </Button>
        <Button size="sm" onClick={() => setIconAlign('center')}>
          Center icon vertically
        </Button>
        <Button
          size="sm"
          onClick={() =>
            toast.error('Upload failed', {
              description:
                'The connection timed out. Check your connection and try uploading the document again.',
              duration: Infinity,
              closeButton: true,
            })
          }
        >
          Show notification
        </Button>
      </div>
      <Toaster iconAlign={iconAlign} />
    </>
  )
}

/** Compare top-aligned and vertically centered status tiles. */
export const IconAlignment: Story = { render: () => <IconAlignmentExample /> }
