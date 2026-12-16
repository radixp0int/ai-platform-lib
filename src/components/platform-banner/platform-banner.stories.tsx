import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { Button } from '../../primitives/button'
import { TopBar } from '../top-bar'
import { PlatformBanner } from './platform-banner'
import { BANNER_KIND_NAMES, BANNER_KINDS } from './platform-banner.fixtures'

const meta = {
  title: 'Components/Platform banner',
  component: PlatformBanner,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'A notice for the whole platform, across the very top of the page, above the top bar and edge to edge: a release, a maintenance window, an incident, the all-clear. It is the shell’s and not a page’s (`Alert` and `Notice` are a page’s). It holds no copy and no clock; the host passes the kind, the message, the time and the one action, and decides when it goes. `info` is the only tone with glass. An incident has no ×, and is announced as an alert.',
      },
    },
  },
  args: { ...BANNER_KINDS.new.props, onDismiss: fn() },
  argTypes: {
    children: { control: 'text' },
    label: { control: 'text' },
    when: { control: 'text' },
    icon: { control: false },
    action: { control: false },
    onNavigate: { control: false },
  },
} satisfies Meta<typeof PlatformBanner>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

/** The five a platform sends: new, maintenance, incident, resolved, and a plain message. */
const renderKinds: Story['render'] = (args) => (
  <div className="flex flex-col gap-4">
    {BANNER_KIND_NAMES.map((name) => {
      const { dismissible, props } = BANNER_KINDS[name]
      return (
        <PlatformBanner
          key={name}
          {...props}
          onDismiss={dismissible ? args.onDismiss : undefined}
        />
      )
    })}
  </div>
)

export const Kinds: Story = { render: renderKinds }

/**
 * At 390px the message wraps and the strip grows. The glyph and the × stay with
 * the first line, and the action sits at the end of the last.
 */
export const Phone: Story = {
  render: renderKinds,
  decorators: [(Story) => <div className="w-[390px] max-w-full">{Story()}</div>],
}

/** An action that does something on the page is a button: "Refresh", "Switch region". */
export const ButtonAction: Story = {
  args: {
    tone: 'warning',
    label: 'Update',
    icon: undefined,
    children: 'A new version is ready. Refresh to get it.',
    action: { label: 'Refresh', onClick: fn() },
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Refresh' }))
    await expect(args.action!.onClick).toHaveBeenCalledOnce()
  },
}

/** The host keeps the state: it decides whether the banner comes back. */
export const Dismissible: Story = {
  args: { ...BANNER_KINDS.resolved.props, dismissLabel: 'Dismiss the all-clear' },
  render: function DismissibleStory(args) {
    const [visible, setVisible] = useState(true)
    return visible ? (
      <PlatformBanner {...args} onDismiss={() => setVisible(false)} />
    ) : (
      <div className="p-4">
        <Button size="sm" onClick={() => setVisible(true)}>
          Show the banner again
        </Button>
      </div>
    )
  },
}

/** Before the top bar, in a column that does not scroll, so it never covers the bar. */
export const AboveTopBar: Story = {
  args: BANNER_KINDS.maintenance.props,
  render: (args) => (
    <div className="flex flex-col">
      <PlatformBanner {...args} onDismiss={args.onDismiss} />
      <TopBar appName="Acme" homeHref="#home" leading={null} trailing={null} />
    </div>
  ),
}
