import { lazy, Suspense } from 'react'
import { SourceFigure } from '../source-figure'
import { figureLabels, mermaidLabels } from './labels'
import { describeDiagram } from './source'
import type { MermaidBlockProps } from './types'

// The renderer is ~470 kB gz (elkjs is most of it), so the page loads it the
// first time a diagram appears rather than with the chat. The widget ships as
// one file, so there the same import is simply inlined.
const MermaidDiagram = lazy(() => import('./mermaid-diagram'))

/**
 * A ```mermaid fence, drawn. Streams: only finished lines are drawn, the last
 * good frame holds while the next line is still invalid, and an error is only
 * reported once the fence closes — as the source, with one plain sentence.
 */
export function MermaidBlock(props: MermaidBlockProps) {
  return (
    <Suspense
      fallback={
        <SourceFigure
          className={props.className}
          status="pending"
          label={props.label ?? describeDiagram(props.code).label}
          source={props.code}
          labels={figureLabels(mermaidLabels(props.labels))}
        />
      }
    >
      <MermaidDiagram {...props} />
    </Suspense>
  )
}
