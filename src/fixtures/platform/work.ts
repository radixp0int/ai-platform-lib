// The workflow runs and approvals the platform pages show. They are the three
// runs the library's run fixtures and the workflow-ws-server variants tell,
// listed here so Home, Tasks and Runs agree.
//
// They belong to one tenant. Every other tenant has none, which is what the
// empty states are for — the same three approvals turning up in every tenant
// would be the fixture showing through.
import type { Tenant } from './tenants'

export type Run = {
  id: string
  title: string
  /** The step the run is on. */
  step: string
  status: 'waiting' | 'running'
  startedBy: { name: string; role: string }
  /** Path below the tenant: where the run's canvas lives. */
  path: string
}

export type Task = {
  id: string
  /** What is being asked for — the approval step's own title. */
  title: string
  run: Run
  stage: string
}

const RUNS: Run[] = [
  {
    id: 'vendor-review',
    title: 'Vendor contract review',
    step: 'Approve review memo',
    status: 'waiting',
    startedBy: { name: 'Dana Whitfield', role: 'Buyer' },
    path: 'workflows/demo',
  },
  {
    id: 'new-hire',
    title: 'New hire · Priya Raman',
    step: 'Approve elevated access',
    status: 'waiting',
    startedBy: { name: 'Rachel Okafor', role: 'Hiring manager' },
    path: 'workflows/live',
  },
  {
    id: 'sev-2',
    title: 'SEV-2 · checkout p99 latency',
    step: 'Detect',
    status: 'running',
    startedBy: { name: 'Sam Raines', role: 'On call, checkout' },
    path: 'workflows/live',
  },
]

const TASKS: Task[] = [
  { id: 'review-memo', title: 'Approve review memo', run: RUNS[0], stage: 'Approve' },
  { id: 'elevated-access', title: 'Approve elevated access', run: RUNS[1], stage: 'Compliance' },
]

const OWNER = 'alderfinch-group'

const owns = (tenant: Tenant) => tenant.id === OWNER && tenant.spaces.includes('workflows')

export const runsFor = (tenant: Tenant): Run[] => (owns(tenant) ? RUNS : [])

export const tasksFor = (tenant: Tenant): Task[] => (owns(tenant) ? TASKS : [])
