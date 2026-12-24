import type { RunDetail } from '../../engine/wireProtocol'

export type RecommendationProps = {
  /** The recommendation, from the run's detail. */
  rec: NonNullable<RunDetail['recommendation']>
}
