import type { Meta, StoryObj } from '@storybook/react-vite'
import { use, type ReactNode } from 'react'
import { AppShell } from '../app-shell'
import { InsightsPage } from './insights-page'
import { PAGE_VIEWPORTS, PORTRAIT, TABLET } from '../story-viewports'

const base = '/t/alderfinch-group'

const meta = {
  title: 'Recipes/Insights',
  component: AppShell,
  parameters: { layout: 'fullscreen', viewport: PAGE_VIEWPORTS },
  args: { initialPath: `${base}/insights` },
} satisfies Meta<typeof AppShell>
export default meta
type Story = StoryObj<typeof meta>

/**
 * The Insights page in the shell: the band with the date range and Export,
 * the Overview tiles, questions per day and top topics, then Evaluation
 * scores, User feedback and Errors in responses.
 */
export const Default: Story = {}

export const Dark: Story = { globals: { mode: 'dark' } }

/** At 1024 the Home panel slides over the page, closed, and the grids fold. */
export const Tablet: Story = {
  args: { initialPanelOpen: false },
  globals: TABLET,
}

export const Portrait: Story = {
  args: { initialPanelOpen: false },
  globals: PORTRAIT,
}

/** Today by the hour: per-hour charts, and every change line against yesterday by 14:00. */
export const Today: Story = {
  args: {
    renderSpace: ({ space, base: tenantBase }) =>
      space === 'insights' ? (
        <InsightsPage base={tenantBase} initialRange={{ id: 'today' }} />
      ) : undefined,
  },
}

/**
 * A custom range that starts on the first day of the data: there is nothing
 * before it to compare with, so every change line says so.
 */
export const NoEarlierData: Story = {
  args: {
    renderSpace: ({ space, base: tenantBase }) =>
      space === 'insights' ? (
        <InsightsPage
          base={tenantBase}
          initialRange={{ id: 'custom', from: '2026-10-26', to: '2026-11-08' }}
        />
      ) : undefined,
  },
}

/** A page that never arrives, so the shell's `Suspense` fallback stays up. */
const never = new Promise<ReactNode>(() => {})
function StillLoading(): ReactNode {
  return use(never)
}

/**
 * While the section loads lazily: the shell and its bar stay, and the band keeps
 * the route's trail and title with "Loading Insights…" under it. The pool of
 * light sweeps across it and the dots pulse twice as fast as on a settled page;
 * quiet skeleton cards sit in the page's own layout. It draws 200 ms after the
 * route starts to load, so a quick one never flashes it.
 */
export const Loading: Story = {
  args: {
    renderSpace: ({ space }) => (space === 'insights' ? <StillLoading /> : undefined),
  },
}

export const LoadingDark: Story = {
  ...Loading,
  globals: { mode: 'dark' },
}
