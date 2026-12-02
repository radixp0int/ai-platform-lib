import type { Meta, StoryObj } from '@storybook/react-vite'
import { Suspense, lazy, useMemo } from 'react'
import { PageBand } from '../page-header'
import { LoadingScreen } from './loading-screen'

const meta = {
  title: 'Components/Loading screen',
  component: LoadingScreen,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'A generic loading screen for anything still on its way into the host’s content area: a micro-frontend, a lazily loaded route or section. It knows nothing about what it stands in for. The shell around it is already there, so this is a glass band with a status line ("Loading Insights…") and a plain skeleton under it. The pool of light sweeps across the band every 3.2 s and the dots pulse twice as fast as on a settled page, so there is no spinner. It waits 300 ms before it draws anything, so a quick load never flashes it, and it stands still under `prefers-reduced-motion`.',
      },
    },
  },
  args: {
    name: 'Insights',
    // The stories draw it at once; an app leaves the 300 ms.
    delay: 0,
  },
} satisfies Meta<typeof LoadingScreen>
export default meta
type Story = StoryObj<typeof meta>

/** The band says what is loading, with "Loading Insights…" as a status. */
export const Default: Story = {}

export const Dark: Story = { globals: { mode: 'dark' } }

/** A host that does not know what it is loading leaves out the `name`. */
export const WithoutAName: Story = {
  args: { name: undefined },
}

/** A host that knows where the page sits can give the trail. */
export const WithATrail: Story = {
  args: { breadcrumbs: [{ label: 'Overview', href: '#overview' }, { label: 'Measure' }] },
}

/** The thing that is loading: a band of its own, as a settled page draws it. */
function Remote() {
  return (
    <PageBand
      title="Insights"
      description="Loaded from the remote."
      breadcrumbs={[{ label: 'Overview', href: '#overview' }, { label: 'Measure' }]}
    >
      <section
        aria-label="Insights"
        className="min-h-48 rounded-[14px] bg-panel-solid p-5 shadow-[0_0_0_1px_var(--line)]"
      >
        The remote has arrived.
      </section>
    </PageBand>
  )
}

/** Stands in for `import('insights/App')` in a host that loads a micro-frontend. */
function arrives(after: number) {
  return new Promise<{ default: typeof Remote }>((resolve) =>
    setTimeout(() => resolve({ default: Remote }), after),
  )
}

function Host({ after }: { after: number }) {
  // A new `lazy` for each mount, so that the story shows the fallback every time.
  const Insights = useMemo(() => lazy(() => arrives(after)), [after])
  return (
    <Suspense fallback={<LoadingScreen name="Insights" />}>
      <Insights />
    </Suspense>
  )
}

/**
 * How a host uses it: as the `fallback` of a `Suspense` around the micro-frontend
 * it loads. This one takes three seconds to arrive; the screen shows after 300 ms
 * and goes when the remote is there.
 */
export const WhileAMicroFrontendLoads: Story = {
  render: () => <Host after={3000} />,
}

/** One that arrives within the 300 ms never shows the screen at all. */
export const ArrivesQuickly: Story = {
  render: () => <Host after={60} />,
}

/** `delay` is how long it waits before it draws anything. Here, a second and a half. */
export const Delayed: Story = {
  args: { delay: 1500 },
}

/**
 * A host that knows the layout of what is coming passes a skeleton of its own,
 * the height of the real band, and a stand-in for its actions.
 */
export const OwnSkeleton: Story = {
  args: { name: 'Chat history', withActions: true, bandHeight: 175 },
  render: (args) => (
    <LoadingScreen {...args}>
      <div aria-hidden="true" className="grid gap-4 md:grid-cols-[320px_1fr]">
        <div className="h-72 rounded-[14px] border border-line bg-panel-solid" />
        <div className="h-72 rounded-[14px] border border-line bg-panel-solid" />
      </div>
    </LoadingScreen>
  ),
}

/** `null` for the children leaves the band alone, for a host that cannot guess the layout. */
export const BandOnly: Story = {
  args: { children: null },
}
