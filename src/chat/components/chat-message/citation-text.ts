import type { Source } from '../../engine/types'
import { mapProse } from '../markdown/fences'

/**
 * The answer with its `[n]` markers taken out. Only numbers that match a source
 * are markers, and code is left alone: `A[1]` there is an index or a node.
 */
export function withoutCitations(text: string, sources: Source[]): string {
  if (!sources.length) return text
  // Not a link's own "[1](…)".
  const marker = `\\[(?:${sources.map((s) => s.id).join('|')})\\](?!\\()`
  // An inline code span, or a run of markers ("[1][2]", "[1], [2]") and the
  // space around it.
  const pattern = new RegExp(
    `(\`+)[\\s\\S]*?\\1|[ \\t]*${marker}(?:[ \\t]*,?[ \\t]*${marker})*[ \\t]*`,
    'g',
  )
  return mapProse(text, (prose) =>
    prose.replace(pattern, (match, ticks: string | undefined, offset: number) => {
      if (ticks) return match
      // Keep the indent of a line that opens with a marker, and otherwise the
      // space after it, so "a [1] b" reads "a b" and "a [1]." reads "a.".
      const lineStart = offset === 0 || prose[offset - 1] === '\n'
      return (lineStart ? /^[ \t]*/ : /[ \t]*$/).exec(match)![0]
    }),
  )
}

/** The answer as written, with the sources its numbers point to listed under it. */
export function withCitations(text: string, sources: Source[], heading: string): string {
  const list = sources.map((s) => `[${s.id}] ${s.title}${s.url ? ` - ${s.url}` : ''}`)
  return `${text.trimEnd()}\n\n${heading}\n${list.join('\n')}`
}
