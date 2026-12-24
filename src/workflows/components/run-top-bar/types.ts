import type { ReactNode } from 'react'
import type { ControlAction, RunPhase } from '../../engine/index'

/** A status pill that says more than the waiting count: "Paused", "Failed at portal.notify". */
export type RunTopBarStatus = { label: string; tone: 'needs' | 'failed' | 'running' | 'done' }

export type RunTopBarProps = {
  className?: string
  /** The run's name. */
  title: string
  /** Makes the title a link, to the workflow the run belongs to. */
  titleHref?: string
  /** Makes "Workflows" before the title a link to the list. */
  parentHref?: string
  /** Decisions waiting on a person, shown as a pill. */
  waitingCount: number
  /** Shown in place of the waiting pill. */
  status?: RunTopBarStatus
  /** Where the run is, which decides the controls offered. */
  phase: RunPhase
  /** Called to pause, resume or restart. */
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
  /** Brings the run panel back. */
  onShowRunPanel?: () => void
  /** Whether the step panel is showing. */
  detailsOpen: boolean
  /** Shows or hides it. */
  onToggleDetails: () => void
  /** Whether the log is out. */
  logOpen: boolean
  /** Opens or closes it. */
  onToggleLog: () => void
}
