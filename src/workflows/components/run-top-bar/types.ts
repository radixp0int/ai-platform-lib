import type { ReactNode } from 'react'
import type { ControlAction, RunPhase } from '../../engine/index'

/** A status pill that says more than the waiting count: "Paused", "Failed at portal.notify". */
export type RunTopBarStatus = { label: string; tone: 'needs' | 'failed' | 'running' | 'done' }

export type RunTopBarProps = {
  title: string
  /** Makes the title a link, to the workflow the run belongs to. */
  titleHref?: string
  /** Makes "Workflows" before the title a link to the list. */
  parentHref?: string
  waitingCount: number
  /** Shown in place of the waiting pill. */
  status?: RunTopBarStatus
  phase: RunPhase
  onControl: (action: ControlAction) => void
  /** Renames the restart control: "Run again" on a run that has ended. */
  restartLabel?: string
  /** Sits in the middle of the bar: a view toggle, say. Moves right when the bar narrows. */
  viewSwitch?: ReactNode
  /**
   * `bar` is the 72px bar on the panel colour. `band` is the slim navy row that
   * joins the app's top bar over a full-width run.
   */
  variant?: 'bar' | 'band'
  /** False shows the button that brings the run panel back. */
  runPanelOpen?: boolean
  onShowRunPanel?: () => void
  detailsOpen: boolean
  onToggleDetails: () => void
  logOpen: boolean
  onToggleLog: () => void
}
