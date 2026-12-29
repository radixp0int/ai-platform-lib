import {
  createContext,
  memo,
  useContext,
  useDeferredValue,
  useMemo,
  type ComponentProps,
  useId,
} from 'react'
import ReactMarkdown, { type Components, type ExtraProps } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import type { Source } from '../../engine/types'
import { citationPreview, markRanges, type CitationPreview } from '../../engine/highlights'
import { useHighlightRanges } from '../../engine/useHighlights'
import { CitationChip } from '../citation-chip'
import type { CitationPreviewLookup } from '../citation-chip'
import { ChartBlock } from '../../../components/chart-block'
import { CodeEditor, languageLabels } from '../../../components/code-editor'
import { MermaidBlock } from '../../../components/mermaid-block'
import { CopyButton } from '../../../primitives/copy-button'
import { useUiSize } from '../../../lib/uiSize'
import { isClosedFence, mapProse } from './fences'
import type { MarkdownChartOptions, MarkdownProps, MarkdownQuoteStyle } from './types'

/**
 * The blockquote's classes. With every option at its default this is the
 * library quote as it always was (`ui-turn-rail my-3 pl-4 text-ink-soft italic`).
 * The options are independent so each part of the alternative look — the
 * accent rail, upright full-ink text, the extra room, the wash — can be taken
 * on its own.
 */
function quoteClass({
  quoteRail = 'subtle',
  quoteFont = 'italic',
  quoteSpacing = 'snug',
  quoteTint = false,
}: MarkdownQuoteStyle): string {
  return [
    'ui-turn-rail my-3',
    quoteRail === 'accent' && 'ui-turn-rail--accent',
    quoteSpacing === 'roomy' ? 'px-3.5 py-3' : 'pl-4',
    quoteTint && 'bg-quote-tint',
    quoteFont === 'regular' ? 'text-ink' : 'text-ink-soft italic',
  ]
    .filter(Boolean)
    .join(' ')
}

/**
 * Rewrites [n] markers into markdown links ([n](#cite-n)) that the `a`
 * component below turns into CitationChips. Only numbers matching a real
 * source id are rewritten, so bracketed prose like [sic] passes through.
 * While streaming, a half-received trailing marker ("[" / "[12") is hidden
 * so it never flickers as plain text.
 *
 * Fenced blocks are left alone: `A[1]` is a mermaid node, not a citation, and
 * rewriting it would break the diagram. Markers inside inline code spans
 * would still be rewritten; the canned demo data keeps [n] out of those.
 */
function linkifyCitations(text: string, sources: Source[] | undefined, streaming: boolean): string {
  const ids = new Set(sources?.map((s) => s.id))
  return mapProse(text, (prose, last) => {
    let out = ids.size
      ? prose.replace(/\[(\d+)\]/g, (match, n) =>
          ids.has(Number(n)) ? `[${n}](#cite-${n})` : match,
        )
      : prose
    if (streaming && last) out = out.replace(/\[\d*$/, '')
    return out
  })
}

const CITE_PREFIX = '#cite-'

/**
 * Highlighting needs raw HTML read, and the text it is read from is a source
 * document somebody else wrote. So what comes out of it is cut back to the safe
 * list (GitHub's), plus the `<mark>` that carries a highlight: no scripts,
 * frames, styles, redirects or event handlers.
 */
const HIGHLIGHT_PLUGINS: ComponentProps<typeof ReactMarkdown>['rehypePlugins'] = [
  rehypeRaw,
  [rehypeSanitize, { ...defaultSchema, tagNames: [...(defaultSchema.tagNames ?? []), 'mark'] }],
]

/**
 * What the elements below need to know about the whole message.
 *
 * A context rather than closures, because of how react-markdown uses
 * `components`: each entry is a component *type*. `Markdown` renders on every
 * streamed token, so an entry written inline there is a new type every token,
 * and React throws away everything under it and draws it again. A code block
 * in a list item lost its scroll, its find query and its focus; a citation
 * chip lost its open card; a diagram lost the frame it was holding. So every
 * entry lives at module level and never changes identity, and what varies per
 * message arrives here.
 */
type MarkdownContextValue = {
  source: string
  streaming: boolean
  chart?: MarkdownChartOptions
  previewFor: CitationPreviewLookup
  onCite?: (id: number) => void
  quote: MarkdownQuoteStyle
}

const MarkdownContext = createContext<MarkdownContextValue>({
  source: '',
  streaming: false,
  previewFor: () => null,
  quote: {},
})

function Pre({ node, children }: ComponentProps<'pre'> & ExtraProps) {
  const { source, streaming, chart } = useContext(MarkdownContext)
  const compact = useUiSize() === 'compact'
  const code = node?.children[0]
  const lang =
    code?.type === 'element' && Array.isArray(code.properties.className)
      ? code.properties.className
      : []

  const drawn = lang.includes('language-mermaid')
    ? 'mermaid'
    : lang.includes('language-chart')
      ? 'chart'
      : null
  const text =
    code?.type === 'element'
      ? code.children.map((c) => (c.type === 'text' ? c.value : '')).join('')
      : ''

  if (code?.type === 'element' && lang.includes('language-json')) {
    return <JsonBlock code={text.replace(/\n$/, '')} />
  }

  if (code?.type === 'element' && drawn) {
    const { start, end } = node?.position ?? {}
    // Positions index the markdown actually rendered, so slicing it gives the
    // fence as written — closing line included, once it has arrived.
    const closed =
      start?.offset != null &&
      end?.offset != null &&
      isClosedFence(source.slice(start.offset, end.offset))
    const body = text.replace(/\n$/, '')
    const open = streaming && !closed
    return drawn === 'mermaid' ? (
      <MermaidBlock code={body} streaming={open} />
    ) : (
      <ChartBlock code={body} streaming={open} {...chart} />
    )
  }

  return (
    <pre
      className={`my-3 overflow-x-auto rounded-surface border border-line bg-code-block p-3.5 font-mono leading-relaxed [&>code]:bg-transparent [&>code]:p-0 ${compact ? 'text-xs' : 'text-ui-sm'}`}
    >
      {children}
    </pre>
  )
}

/**
 * A ```json fence, in the library's code editor, read only: keys, strings and
 * numbers coloured, Find for a long payload, and a copy button in the header.
 * It isn't checked — an answer's JSON may be an excerpt — and a long one
 * scrolls inside the block rather than stretching the answer.
 */
const JsonBlock = memo(function JsonBlock({ code }: { code: string }) {
  const name = languageLabels.json
  return (
    <CodeEditor
      label={`${name} code`}
      title={
        <span className="text-label font-semibold tracking-wide text-ink-soft uppercase">
          {name}
        </span>
      }
      actions={<CopyButton text={code} label={`Copy ${name}`} size="sm" shape="rounded" />}
      language="json"
      value={code}
      readOnly
      validate={false}
      options={{ statusBar: false }}
      className="my-3 max-h-96"
    />
  )
})

/** Highlighted source passage. `data-hl` lets a surface scroll to it. */
function Mark({ children }: ComponentProps<'mark'> & ExtraProps) {
  return (
    <mark data-hl className="ui-highlight-wash rounded px-0.5 text-ink-strong transition-colors">
      {children}
    </mark>
  )
}

function Anchor({ href, children }: ComponentProps<'a'> & ExtraProps) {
  const { previewFor, onCite } = useContext(MarkdownContext)
  if (href?.startsWith(CITE_PREFIX)) {
    const id = Number(href.slice(CITE_PREFIX.length))
    return <CitationChip n={id} preview={previewFor} onClick={() => onCite?.(id)} />
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-brand-fg underline decoration-brand-fg/40 underline-offset-2 transition hover:decoration-brand-fg"
    >
      {children}
    </a>
  )
}

/** The id of the task item being drawn, which names its checkbox. */
const TaskItemContext = createContext<string | undefined>(undefined)

function ListItem({ children, className }: ComponentProps<'li'> & ExtraProps) {
  const id = useId()
  const task = className?.includes('task-list-item') ? id : undefined
  return (
    <li id={task} className="[&>p]:my-0">
      <TaskItemContext value={task}>{children}</TaskItemContext>
    </li>
  )
}

function TaskBox({ node: _node, ...rest }: ComponentProps<'input'> & ExtraProps) {
  return <input {...rest} aria-labelledby={useContext(TaskItemContext)} />
}

function Table({ children }: ComponentProps<'table'> & ExtraProps) {
  const compact = useUiSize() === 'compact'
  return (
    <div className="my-3 overflow-x-auto rounded-surface border border-line">
      <table className={`w-full border-collapse ${compact ? 'text-ui-sm' : 'text-sm'}`}>
        {children}
      </table>
    </div>
  )
}

function Blockquote({ children }: ComponentProps<'blockquote'> & ExtraProps) {
  const { quote } = useContext(MarkdownContext)
  return <blockquote className={quoteClass(quote)}>{children}</blockquote>
}

/**
 * Every element the answer can draw. Module level on purpose — see
 * `MarkdownContext`: none of these may be created while rendering.
 */
const components: Components = {
  mark: Mark,
  a: Anchor,
  p: ({ children }) => <p className="my-2.5 first:mt-0 last:mb-0">{children}</p>,
  h1: ({ children }) => (
    <h1 className="mt-5 mb-2 text-lg font-semibold text-ink-strong first:mt-0">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="mt-5 mb-2 text-base font-semibold text-ink-strong first:mt-0">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-4 mb-1.5 font-semibold text-ink-strong first:mt-0">{children}</h3>
  ),
  ul: ({ children }) => <ul className="my-2.5 list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="my-2.5 list-decimal space-y-1 pl-5">{children}</ol>,
  li: ListItem,
  input: TaskBox,
  strong: ({ children }) => <strong className="font-semibold text-ink-strong">{children}</strong>,
  code: ({ children }) => (
    <code className="rounded bg-code px-1.5 py-0.5 font-mono text-[0.85em] text-ink-strong">
      {children}
    </code>
  ),
  pre: Pre,
  table: Table,
  th: ({ children, style }) => (
    <th
      style={style}
      className="border-b border-line bg-tint/4 px-3 py-1.5 text-left font-semibold whitespace-nowrap text-ink-strong"
    >
      {children}
    </th>
  ),
  td: ({ children, style }) => (
    <td style={style} className="border-b border-line/60 px-3 py-1.5 align-top last:border-b-0">
      {children}
    </td>
  ),
  tr: ({ children }) => <tr className="last:[&>td]:border-b-0">{children}</tr>,
  blockquote: Blockquote,
  hr: () => <hr className="my-4 border-line" />,
}

/** Shared markdown renderer for assistant messages and reference documents. */
export function Markdown({
  text: latest,
  streaming,
  sources,
  onCite,
  highlights,
  activeRef = null,
  quoteRail,
  quoteFont,
  quoteSpacing,
  quoteTint,
  chart,
}: MarkdownProps) {
  // While an answer streams, a long one can take longer to parse than the next
  // token takes to arrive. Deferring lets React skip to the newest text rather
  // than work through every step behind it.
  const deferred = useDeferredValue(latest)
  const text = streaming ? deferred : latest

  // Ranges are resolved against the original `text`, then wrapped in <mark>
  // *before* citation linkify, so highlight offsets are never disturbed by the
  // [n] → [n](#cite-n) rewrite. Rebuilding from original offsets (markRanges)
  // is what keeps multiple ranges from drifting.
  const ranges = useHighlightRanges(highlights, activeRef, text.length)
  const rendered = linkifyCitations(markRanges(text, ranges), sources, !!streaming)

  // Previews are resolved lazily, per chip, when a card is about to open — so
  // a streaming answer carrying ten markers doesn't slice and clean ten
  // passages on every token. The cache makes a second hover of the same chip
  // free.
  const previewFor = useMemo<CitationPreviewLookup>(() => {
    const cache = new Map<number, CitationPreview | null>()
    return (id) => {
      if (!cache.has(id)) {
        const source = sources?.find((s) => s.id === id)
        cache.set(id, source ? citationPreview(source, highlights) : null)
      }
      return cache.get(id) ?? null
    }
  }, [sources, highlights])

  // The callback and context can change while an older answer's text does not.
  // Keep the parser element stable so streamed tokens in another answer do not reparse it.
  const hasHighlights = ranges.length > 0
  const document = useMemo(
    () => (
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={hasHighlights ? HIGHLIGHT_PLUGINS : undefined}
        components={components}
      >
        {rendered}
      </ReactMarkdown>
    ),
    [rendered, hasHighlights],
  )

  return (
    <MarkdownContext
      value={{
        source: rendered,
        streaming: !!streaming,
        chart,
        previewFor,
        onCite,
        quote: { quoteRail, quoteFont, quoteSpacing, quoteTint },
      }}
    >
      {document}
      {streaming && <span className="text-accent">▍</span>}
    </MarkdownContext>
  )
}
