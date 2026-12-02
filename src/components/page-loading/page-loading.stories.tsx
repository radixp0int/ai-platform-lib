import type { Meta, StoryObj } from '@storybook/react-vite'
import { Suspense, use, type ReactNode } from 'react'
import { PageLoading } from './page-loading'

const meta = {
  title: 'Components/Page loading',
  component: PageLoading,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The fallback of a page, a route or a section that loads lazily. The shell around it is already there, so this is the page’s own band: its trail and title, a status line, and the glass at work, with quiet skeleton cards under it. The pool of light sweeps across the band every 3.2 s and the dots pulse twice as fast as on a settled page, so there is no spinner. It waits 200 ms before it draws anything, so a quick load never flashes it, and it stands still under `prefers-reduced-motion`.',
      },
    },
  },
  args: {
    title: 'Insights',
    breadcrumbs: [{ label: 'Overview', href: '#overview' }, { label: 'Measure' }],
    // The stories draw it at once; an app leaves the 200 ms.
    delay: 0,
  },
} satisfies Meta<typeof PageLoading>
export default meta
type Story = StoryObj<typeof meta>

/** The band keeps the route’s trail and title, with "Loading Insights…" as a status. */
export const Default: Story = {}

export const Dark: Story = { globals: { mode: 'dark' } }

/** Something that never arrives, so the fallback stays. */
const never = new Promise<ReactNode>(() => {})
function Insights(): ReactNode {
  return use(never)
}

/**
 * How an app uses it: as the `fallback` of a `Suspense`. It draws nothing for the
 * first 200 ms, so a load that is quicker than that never flashes it.
 */
export const InASuspense: Story = {
  args: { delay: undefined },
  render: (args) => (
    <Suspense fallback={<PageLoading {...args} />}>
      <Insights />
    </Suspense>
  ),
}

/** `delay` is how long it waits before it draws anything. Here, a second and a half. */
export const Delayed: Story = {
  args: { delay: 1500 },
}

/**
 * A page with no actions on its band, a band of its own height (`bandHeight`), and
 * a skeleton of its own: a list and a detail.
 */
export const OwnSkeleton: Story = {
  args: { title: 'Chat history', breadcrumbs: undefined, withActions: false, bandHeight: 175 },
  render: (args) => (
    <PageLoading {...args}>
      <div aria-hidden="true" className="grid gap-4 md:grid-cols-[320px_1fr]">
        <div className="h-72 rounded-[14px] border border-line bg-panel-solid" />
        <div className="h-72 rounded-[14px] border border-line bg-panel-solid" />
      </div>
    </PageLoading>
  ),
}
