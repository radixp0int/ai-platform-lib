import type { RunDetail } from '../../engine/wireProtocol'

export type RecommendationProps = {
  className?: string
  /** The recommendation, from the run's detail. */
  rec: NonNullable<RunDetail['recommendation']>
}
