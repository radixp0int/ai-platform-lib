import type { RunDetail } from '../../engine/wireProtocol'

export type HowItGotHereProps = {
  /** The run's trail, from its detail. */
  trace: NonNullable<RunDetail['trace']>
}
