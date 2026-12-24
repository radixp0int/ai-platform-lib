import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import type { StageProgressProps } from '../stage-progress'

/** The pill beside the run's title. */
export type RunBandStatus = { label: string; tone: 'needs' | 'failed' | 'running' | 'done' }

/** The stage bar under the facts. */
export type RunBandProgress = Pick<
  StageProgressProps,
  'label' | 'segments' | 'names' | 'failed' | 'current'
> & {
  /** Words beside the bar, for a bar too long to name its stages. */
  caption?: string
}

/** A figure at the end of the stage bar that opens what it counts. */
export type RunBandCounter = { label: string; tone: 'needs' | 'failed'; onClick: () => void }

export type RunBandProps = {
  className?: string
  /** The trail to the run, the last being its workflow. */
  crumbs: { label: string; href: string }[]
  /** The picked view, such as `canvas` or `details`. */
  view: string
  /** The views of the run, as tabs. */
  views: { value: string; label: ReactNode }[]
  /** Called with the picked view's value. */
  onViewChange: (view: string) => void
  /** Buttons at the end of the top row: `RunBandButton`s. */
  actions?: ReactNode
  /** The run's heading. */
  title: ReactNode
  /** The run's state, beside the heading. */
  status?: RunBandStatus
  /** A line of facts about the run. */
  facts?: ReactNode
  /** How far the run has got. */
  progress?: RunBandProgress
  /** Figures at the end of the progress line. */
  counters?: RunBandCounter[]
}

export type RunBandButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** A square button for a glyph alone; give it an `aria-label`. */
  iconOnly?: boolean
  ref?: Ref<HTMLButtonElement>
}
