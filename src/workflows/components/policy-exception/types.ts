import type { RunDetail } from '../../engine/wireProtocol'

export type PolicyExceptionProps = {
  /** The exception to show, from the run's detail. */
  exc: NonNullable<RunDetail['exception']>
}
