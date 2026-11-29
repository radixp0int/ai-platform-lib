import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ComponentProps } from 'react'
import { fn } from 'storybook/test'
import { DotsIcon, PauseIcon } from '../../../primitives/icons'
import { RunBand } from './run-band'
import { RunBandButton } from './run-band-button'

/** Owns the picked view, as the run's page would. */
function Toggled(props: ComponentProps<typeof RunBand>) {
  const [view, setView] = useState(props.view)
  return (
    <RunBand
      {...props}
      view={view}
      onViewChange={(next) => {
        setView(next)
        props.onViewChange(next)
      }}
    />
  )
}

const meta = {
  title: 'Workflows/Components/Run band',
  component: RunBand,
  tags: ['autodocs'],
  args: {
    crumbs: [
      { label: 'Workflows', href: '#workflows' },
      { label: 'Vendor contract review', href: '#vendor-review' },
    ],
    view: 'details',
    views: [
      { value: 'canvas', label: 'Canvas' },
      { value: 'details', label: 'Details' },
    ],
    onViewChange: fn(),
    actions: (
      <>
        <RunBandButton>
          <PauseIcon width={13} height={13} />
          Pause run
        </RunBandButton>
        <RunBandButton iconOnly aria-label="More actions">
          <DotsIcon width={15} height={15} />
        </RunBandButton>
      </>
    ),
    title: 'Run R-2041 · Harbor Street Supply Co.',
    status: { label: 'Needs you', tone: 'needs' },
    facts: 'Started 23 minutes ago by the intake form · version 4',
    progress: {
      label: 'Stage 3 of 4 · Approve',
      names: ['Intake', 'Checks', 'Approve', 'Sign'],
      segments: ['done', 'done', 'current', 'upcoming'],
      current: 'waiting',
    },
    counters: [{ label: '1 needs you', tone: 'needs', onClick: fn() }],
  },
  render: (args) => <Toggled {...args} />,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The band over one run. The host passes the trail, the views, the actions as `RunBandButton`s, the status, and the stage bar with its counters.',
      },
    },
  },
} satisfies Meta<typeof RunBand>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A failed step: the bar and its counter turn to the danger colour. */
export const Failed: Story = {
  args: {
    status: { label: 'Failed at Registry check', tone: 'failed' },
    progress: {
      label: 'Stage 2 of 4 · Checks',
      names: ['Intake', 'Checks', 'Approve', 'Sign'],
      segments: ['done', 'current', 'upcoming', 'upcoming'],
      failed: [1],
      current: 'failed',
    },
    counters: [{ label: '1 failed step', tone: 'failed', onClick: fn() }],
  },
}

/** Too many stages to name: a continuous bar with a caption. */
export const LongRun: Story = {
  args: {
    status: { label: 'Running', tone: 'running' },
    progress: {
      label: 'Stage 8 of 14 · Reconcile',
      caption: 'Stage 8 of 14 · Reconcile',
      segments: Array.from({ length: 14 }, (_, i) =>
        i < 7 ? 'done' : i === 7 ? 'current' : 'upcoming',
      ),
      current: 'running',
    },
    counters: [],
  },
}
