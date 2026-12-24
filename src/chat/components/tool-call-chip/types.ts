import type { ReactNode } from 'react'
import type { ToolCall } from '../../engine/types'

/** The words on a tool call's chip. */
export type ToolCallChipLabels = {
  /** While the call runs, given its name: `Running search…`. */
  running: (name: string) => ReactNode
  /** Over a finished call's input, once the chip can be opened. */
  input: ReactNode
  /** Over a finished call's output. */
  output: ReactNode
}

export type ToolCallChipProps = {
  className?: string
  /** The call to draw: its name, state and result. */
  tool: ToolCall
  /** The words on the chip. Any you leave out keep the library wording:
   *  `Running search…`, `Input` and `Output`. */
  labels?: Partial<ToolCallChipLabels>
}
