import type { StepKind } from '../types'

export type KindIconProps = {
  className?: string
  /** Which of the kinds to draw. */
  kind: StepKind
  /** A named person's initials, drawn from 30px up; smaller, a filled figure stands for them. */
  initials?: string
  /** Width and height in pixels. Defaults to 20. */
  size?: number
}
