import type { RunDetail } from '../../engine/wireProtocol'

export type PolicyExceptionProps = {
  className?: string
  /** The exception to show, from the run's detail. */
  exc: NonNullable<RunDetail['exception']>
}
