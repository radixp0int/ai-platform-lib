import { isCited } from '../../engine/citations'
import type { Source } from '../../engine/types'

/** Which of a list's sources are shown: all, the cited ones, or the ones only read. */
export type Filter = 'all' | 'used' | 'unused'

export const fitsFilter = (source: Source, filter: Filter) =>
  filter === 'all' || isCited(source) === (filter === 'used')
