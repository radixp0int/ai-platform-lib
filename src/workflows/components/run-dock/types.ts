import type { ReactNode } from 'react'

/** Which of the dock's two sheets is open. */
export type RunDockPanel = 'run' | 'attention'

/** One stage on the dock's little bar. */
export type RunDockSegment = 'done' | 'current' | 'failed' | 'upcoming'

/** A number on the attention button: "1 Needs approval", "1 Error". */
export type RunDockCount = {
  count: number
  label: string
  /** `error` is the old word for `danger` and goes after one release. */
  tone: 'needs' | 'danger' | 'error'
}

export type RunDockProps = {
  /** How far the run has got, and the sheet that says more. */
  run: {
    /** Words on the button: "Approve · stage 4 of 5". */
    label: string
    /** One per stage. Past eight they are drawn as one bar filled to the share done. */
    segments: RunDockSegment[]
    /** The sheet's heading. */
    title: string
    /** A few words at the end of the heading. */
    aside?: string
    /** The sheet's body: `RunDockStages`, say. */
    content: ReactNode
  }
  /** What needs a look. Leave out, or give no counts, when nothing does. */
  attention?: {
    counts: RunDockCount[]
    /** The sheet's heading. Defaults to "Needs attention". */
    title?: string
    aside?: string
    /** The sheet's body: `RunDockAttention`, say. */
    content: ReactNode
  }
  /** The open sheet, or null. */
  open: RunDockPanel | null
  /** Called with the sheet to open, or `null` to close. */
  onOpenChange: (open: RunDockPanel | null) => void
  /** Names the dock for assistive tech. */
  label?: string
  /** Places the dock. It fills the width it is given and centres itself. */
  className?: string
}

export type RunDockStagesProps = {
  className?: string
  /** The stages, in order. */
  stages: {
    name: string
    /** "2 steps · 0:48", "Waiting on Dana W." */
    note: string
    state: RunDockSegment
  }[]
  /** Pairs under the stages: what the run is about, who owns it. */
  facts?: [label: string, value: string][]
}

export type RunDockItem = {
  id: string
  title: string
  /** Where it is and since when. */
  meta?: string
  /** A sentence or two on what happened. */
  note?: ReactNode
  actions?: { label: string; primary?: boolean; onClick: () => void }[]
}

export type RunDockAttentionProps = {
  className?: string
  /** A headed list for each kind of thing. A group with no items draws nothing. */
  groups: { title: string; tone: 'needs' | 'danger' | 'error'; items: RunDockItem[] }[]
}
