import { withDefaults } from '../../lib/withDefaults'
import type { SourceFigureLabels } from '../source-figure'
import type { MermaidBlockLabels } from './types'

/** The block's words, with the host's overrides: one set for the loading fallback and the diagram. */
export function mermaidLabels(overrides?: Partial<MermaidBlockLabels>): MermaidBlockLabels {
  return withDefaults(
    {
      drawing: 'Drawing diagram…',
      copy: 'Copy diagram source',
      copied: 'Copied',
      showDiagram: 'Show diagram',
      showSource: 'Show diagram source',
      diagram: 'Diagram',
      source: 'Source',
      error: 'This diagram has an error, so here is its source.',
      unsupported: (label: string) =>
        `This ${label.toLowerCase()} can’t be drawn here yet, so here is its source.`,
    },
    overrides,
  )
}

/** The block's words, as the figure it sits in names them. */
export function figureLabels(labels: MermaidBlockLabels): Partial<SourceFigureLabels> {
  return {
    drawing: labels.drawing,
    drawn: labels.diagram,
    showDrawn: labels.showDiagram,
    source: labels.source,
    showSource: labels.showSource,
    copy: labels.copy,
    copied: labels.copied,
  }
}
