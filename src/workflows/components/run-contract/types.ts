import type { RunInputSpec, RunOutputSpec } from '../../engine/wireProtocol'

export type RunContractProps = {
  /** What must be given to start it. */
  inputs: RunInputSpec[]
  /** What a finished run produces. */
  outputs: RunOutputSpec[]
}
