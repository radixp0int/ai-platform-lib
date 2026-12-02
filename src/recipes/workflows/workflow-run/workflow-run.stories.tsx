import type { Meta, StoryObj } from '@storybook/react-vite'
import { DEFAULT_TENANT_ID } from '../../../fixtures/platform/tenants'
import { AppShell } from '../../app-shell'
import { SUPPLIER_RUN, VENDOR_RUN_DONE } from '../fixtures/runs'
import { WorkflowRunPage } from './workflow-run-page'
import { hostedPage } from '../hosted-page'
import { PAGE_VIEWPORTS, PORTRAIT, TABLET } from '../../story-viewports'

const base = `/t/${DEFAULT_TENANT_ID}`
const run = `${base}/workflows/vendor-contract-review/runs/4821`

const hosted = hostedPage(WorkflowRunPage, (path) =>
  path.startsWith('/workflows/vendor-contract-review/runs/'),
)

// One run's page inside the app shell, on the shell's own
// `/workflows/<id>/runs/<run>` route: Canvas | Details.
const meta = {
  title: 'Recipes/Workflow run',
  component: AppShell,
  args: { initialPath: run, initialPanelOpen: false },
  parameters: {
    layout: 'fullscreen',
    viewport: PAGE_VIEWPORTS,
    docs: {
      description: {
        component:
          'The Finals 2.0 run page. Details (boards FinalRun2, RunA1 to RunA3) has a navy band with the trail, the Canvas | Details toggle, the title and status, a line of facts and the stage bar with its counters, and groups the steps by stage (`RunStepGroups`) beside the selected step (`TraceInspector`) with an approval or failed bar on top. Canvas (board “Workflow run 2.0 · Canvas”) gives the React Flow map the height: one slim row (`RunTopBar`), a floating dock for the stages and what needs a look (`RunDock`), and a side panel for the picked step (`StepInspector`). A run that needs you opens on Details with that step selected, a failed step opens on Trace, a finished run offers Run again.',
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
  globals: TABLET,
}

/** FinalRun2Portrait: 834 wide, dark. The panel is its own screen, with a way back to the list. */
export const Portrait: Story = {
  globals: PORTRAIT,
}

/** RunA2: the failed step opens on Trace, with Retry step on top. */
export const FailedStep: Story = {
  args: { initialPath: `${run}?view=details&step=portal-notify` },
}

/** The Canvas view of the same run: the slim row, the graph and the dock. */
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
