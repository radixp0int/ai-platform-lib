import type { RunInputSpec, RunOutputSpec } from '../../engine/wireProtocol'

export type RunContractProps = {
  className?: string
  /** What must be given to start it. */
  inputs: RunInputSpec[]
  /** What a finished run produces. */
  outputs: RunOutputSpec[]
}
