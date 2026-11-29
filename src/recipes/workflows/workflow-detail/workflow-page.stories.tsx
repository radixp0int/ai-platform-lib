import type { Meta, StoryObj } from '@storybook/react-vite'
import { useMemo } from 'react'
import { DEFAULT_TENANT_ID } from '../../../fixtures/platform/tenants'
import { AppShell, type SpacePageProps } from '../../app-shell'
import { usePlatform } from '../../app-shell/platform-context'
import { RECIPE_VIEWPORTS } from '../../recipe-viewports'
import { VENDOR_CONTRACT_SPEC } from '../fixtures/vendor-contract-review'
import { linksFor } from '../links'
import { WorkflowPage, type WorkflowPageProps } from './workflow-page'

const page = `/t/${DEFAULT_TENANT_ID}/workflows/${VENDOR_CONTRACT_SPEC.id}`

/** The page inside the shell with props a URL can't give it: no runs, a state. */
function Hosted(props: WorkflowPageProps) {
  const platform = usePlatform()
  const links = useMemo(() => linksFor(platform.base, platform.go), [platform.base, platform.go])
  return <WorkflowPage links={links} {...props} />
}
const hosted =
  (props: WorkflowPageProps) =>
  ({ space, path }: SpacePageProps) =>
    space === 'workflows' && path === `/workflows/${VENDOR_CONTRACT_SPEC.id}` ? (
      <Hosted {...props} />
    ) : undefined

// One workflow's page inside the app shell, on the shell's own
// `/workflows/<id>` route.
const meta = {
  title: 'Recipes/Workflow detail',
  component: AppShell,
  args: { initialPath: page },
  parameters: {
    layout: 'fullscreen',
    viewport: { options: RECIPE_VIEWPORTS },
    docs: {
      description: {
        component:
          'The Finals 2.0 workflow page (boards WfDetailB). `PageBand` with the description, its facts and Edit workflow / Start a run; the live run as a square `Alert variant="bar"` strip with Review, Run details and Open live run; then Overview (the shape as a `WorkflowDiagram` whose steps open a Needs / Produces panel, the numbers, who decides, the systems, inputs and outputs), Runs (each row opens that run’s page) and Versions.',
      },
    },
  },
} satisfies Meta<typeof AppShell>
export default meta
type Story = StoryObj<typeof meta>

/** The page as the board draws it: Overview, with the live run's step picked. */
export const Default: Story = {}

export const Dark: Story = { globals: { mode: 'dark' } }

/** 1024 wide, the Workflows panel shut. */
export const Tablet: Story = {
  args: { initialPanelOpen: false },
  globals: { viewport: { value: 'tablet1024', isRotated: false } },
}

/** 834 wide, dark: the diagram scrolls sideways and the step panel stacks. */
export const Portrait: Story = {
  args: { initialPanelOpen: false },
  globals: { mode: 'dark', viewport: { value: 'portrait834', isRotated: false } },
}

export const Runs: Story = { args: { initialPath: `${page}?tab=runs` } }

export const Versions: Story = { args: { initialPath: `${page}?tab=versions` } }

/** Waiting for the workflow: the title, then skeletons. */
export const Loading: Story = { args: { renderSpace: hosted({ state: 'loading' }) } }

/** The workflow could not be loaded: Try again, or back to Workflows. */
export const Unavailable: Story = {
  args: { renderSpace: hosted({ state: 'unavailable', onRetry: () => undefined }) },
}

/** A workflow that has never run: no live strip, and the Runs tab says so. */
export const Empty: Story = {
  args: {
    renderSpace: hosted({
      spec: { ...VENDOR_CONTRACT_SPEC, runs: [], runsTotal: 0 },
      live: null,
      tab: 'runs',
    }),
  },
}
