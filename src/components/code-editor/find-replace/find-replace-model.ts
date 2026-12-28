type TextMatch = {
  start: number
  end: number
  line: number
  column: number
}

export function findTextMatches(source: string, query: string): TextMatch[] {
  if (!query) return []
  const matches: TextMatch[] = []
  // Matched against the source itself: lowercasing a copy moves every later
  // offset when a letter lowercases to more than one, as `İ` does.
  const pattern = new RegExp(query.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'), 'giu')
  // Line and column are carried forward from the previous match, so the text
  // is walked once. Splitting everything before each match instead made a
  // search for `"` in a long document quadratic.
  let line = 1
  let lineStart = 0
  let nextBreak = source.indexOf('\n')
  for (const { index: found, 0: text } of source.matchAll(pattern)) {
    while (nextBreak !== -1 && nextBreak < found) {
      line++
      lineStart = nextBreak + 1
      nextBreak = source.indexOf('\n', lineStart)
    }
    matches.push({ start: found, end: found + text.length, line, column: found - lineStart })
  }
  return matches
}

/** `matches` are in order and do not overlap, as `findTextMatches` returns them. */
export function replaceAllText(source: string, matches: TextMatch[], replacement: string): string {
  let out = ''
  let at = 0
  for (const match of matches) {
    out += source.slice(at, match.start) + replacement
    at = match.end
  }
  return out + source.slice(at)
}

type SearchPart<T> = { source: T; text: string; matchStart: number | null }

/** Split styled source runs at search boundaries without losing their original metadata. */
export function splitSearchParts<T extends { text: string }>(
  parts: T[],
  query: string,
): SearchPart<T>[] {
  if (!query) return parts.map((source) => ({ source, text: source.text, matchStart: null }))
  const text = parts.map((part) => part.text).join('')
  const ranges = findTextMatches(text, query)
  if (!ranges.length)
    return parts.map((source) => ({ source, text: source.text, matchStart: null }))
  const out: SearchPart<T>[] = []
  let offset = 0
  for (const source of parts) {
    const start = offset
    const end = start + source.text.length
    const cuts = new Set([start, end])
    for (const match of ranges) {
      if (match.start > start && match.start < end) cuts.add(match.start)
      if (match.end > start && match.end < end) cuts.add(match.end)
    }
    const sorted = [...cuts].sort((a, b) => a - b)
    for (let i = 0; i < sorted.length - 1; i++) {
      const from = sorted[i]
      const to = sorted[i + 1]
      if (to <= from) continue
      const match = ranges.find((range) => from >= range.start && to <= range.end)
      out.push({ source, text: text.slice(from, to), matchStart: match?.start ?? null })
    }
    offset = end
  }
  return out
}
