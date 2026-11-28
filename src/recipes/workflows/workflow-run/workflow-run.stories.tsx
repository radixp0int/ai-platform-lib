import type { Meta, StoryObj } from '@storybook/react-vite'
import { useMemo } from 'react'
import { DEFAULT_TENANT_ID } from '../../../fixtures/platform/tenants'
import { AppShell, type SpacePageProps } from '../../app-shell'
import { usePlatform } from '../../app-shell/platform-context'
import { RECIPE_VIEWPORTS } from '../../recipe-viewports'
import { SUPPLIER_RUN, VENDOR_RUN_DONE } from '../fixtures/runs'
import { linksFor } from '../links'
import { WorkflowRunPage, type WorkflowRunPageProps } from './workflow-run-page'

const base = `/t/${DEFAULT_TENANT_ID}`
const run = `${base}/workflows/vendor-contract-review/runs/4821`

/** The page inside the shell with props a URL can't give it: another run, a state. */
function Hosted(props: WorkflowRunPageProps) {
  const platform = usePlatform()
  const links = useMemo(() => linksFor(platform.base, platform.go), [platform.base, platform.go])
  return <WorkflowRunPage links={links} {...props} />
}
const hosted =
  (props: WorkflowRunPageProps) =>
  ({ space, path }: SpacePageProps) =>
    space === 'workflows' && path.startsWith('/workflows/vendor-contract-review/runs/') ? (
      <Hosted {...props} />
    ) : undefined

// One run's page inside the app shell, on the shell's own
// `/workflows/<id>/runs/<run>` route: Canvas | Details in a slim navy band.
const meta = {
  title: 'Recipes/Workflow run',
  component: AppShell,
  args: { initialPath: run, initialPanelOpen: false },
  parameters: {
    layout: 'fullscreen',
    viewport: { options: RECIPE_VIEWPORTS },
    docs: {
      description: {
        component:
          'The Finals 2.0 run page (boards FinalRun2, RunA1 to RunA3). A slim navy band holds the trail, the Canvas | Details toggle, the title and status, a line of facts and the stage bar with its counters. Details groups the steps by stage (`RunStepGroups`) beside the selected step (`TraceInspector`) with an approval or failed bar on top; Canvas is the React Flow map of the run. A run that needs you opens on Details with that step selected, a failed step opens on Trace, a finished run offers Run again.',
      },
    },
  },
} satisfies Meta<typeof AppShell>
export default meta
type Story = StoryObj<typeof meta>

/** RunA1: waiting on your approval, opened on that step's Summary. */
export const Default: Story = {}

export const Dark: Story = { globals: { mode: 'dark' } }

/** RunA3Tablet: 1024 wide, the list beside the panel. */
export const Tablet: Story = {
  globals: { viewport: { value: 'tablet1024', isRotated: false } },
}

/** FinalRun2Portrait: 834 wide, dark. The panel is its own screen, with a way back to the list. */
export const Portrait: Story = {
  globals: { mode: 'dark', viewport: { value: 'portrait834', isRotated: false } },
}

/** RunA2: the failed step opens on Trace, with Retry step on top. */
export const FailedStep: Story = {
  args: { initialPath: `${run}?view=details&step=portal-notify` },
}

/** The Canvas view of the same run. */
export const Canvas: Story = { args: { initialPath: `${run}?view=canvas` } }

/** Canvas with the run log open, as "Open run log" links to it. */
export const RunLogOpen: Story = { args: { initialPath: `${run}?view=canvas&log=open` } }

/** RunA3: twelve stages. The bar drops the names, and finished stages start folded. */
export const LongRun: Story = {
  args: {
    initialPath: `${base}/workflows/supplier-onboarding/runs/${SUPPLIER_RUN.trace.id}`,
  },
}

/** A finished run: it opens on its last step, and the band offers Run again. */
export const Finished: Story = {
  args: {
    initialPath: `${base}/workflows/vendor-contract-review/runs/${VENDOR_RUN_DONE.trace.id}`,
  },
}

/** Waiting for the run: the band and both columns as skeletons. */
export const Loading: Story = { args: { renderSpace: hosted({ state: 'loading' }) } }

/** The run could not be loaded: Try again, or back to Workflows. */
export const Unavailable: Story = {
  args: { renderSpace: hosted({ state: 'unavailable', onRetry: () => undefined }) },
}

/** A run that hasn't begun: no steps yet. */
export const Empty: Story = {
  args: {
    renderSpace: hosted({
      run: {
        workflowId: 'vendor-contract-review',
        subject: 'Not started',
        facts: 'Waiting for its first step · v12',
        version: 'v12',
        layout: {},
        trace: {
          id: '4822',
          workflow: 'Vendor contract review',
          title: 'Not started',
          state: 'running',
          startedBy: 'You',
          startedLabel: 'Just now',
          elapsed: 0,
          stages: [],
          steps: [],
        },
      },
      view: 'details',
    }),
  },
}
