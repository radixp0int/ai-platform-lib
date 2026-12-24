import type { NavigateHandler } from '../../../primitives/link'

/** Where a workflow's live run stands: it needs you, waits on someone, failed, runs, or none. */
export type WorkflowPanelStatus = 'needs' | 'waiting' | 'failed' | 'running' | 'idle'

export type WorkflowPanelItem = {
  id: string
  name: string
  status: WorkflowPanelStatus
  /** What is happening in the live run: "Waiting on you", the step that failed. */
  now?: string
}

export type WorkflowsFlyoutProps = {
  /** The workflows to list. */
  workflows: WorkflowPanelItem[]
  /** Where a workflow's row goes. */
  hrefFor: (id: string) => string
  /** Where "All workflows" goes. */
  allHref: string
  /** Takes a link's click, so a client-side router can handle it. */
  onNavigate?: NavigateHandler
}

export type WorkflowsPanelProps = (WorkflowsFlyoutProps & {
  /** The workflow being viewed, marked in the list. */
  activeId?: string
  /**
   * The old name of `activeId`.
   * @deprecated Renamed to `activeId`. Goes after one release.
   */
  currentId?: string
  /** Marks "All workflows": the list itself is the page. */
  allCurrent?: boolean
}) & { className?: string }
