import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import type { Highlight, Source } from '../../engine/types'
import { Markdown } from './markdown'

// The diagram renderer is its own component, with its own tests and a heavy
// dependency; here it only has to be handed the right fence.
vi.mock('../../../components/mermaid-block', () => ({
  MermaidBlock: ({ code, streaming }: { code: string; streaming: boolean }) => (
    <div data-testid="mermaid" data-streaming={String(streaming)}>
      {code}
    </div>
  ),
}))
// What the chart block was handed besides its fence, newest last.
const chartProps = vi.hoisted(() => [] as Record<string, unknown>[])
vi.mock('../../../components/chart-block', () => ({
  ChartBlock: ({ code, streaming, ...rest }: { code: string; streaming: boolean }) => {
    chartProps.push(rest)
    return (
      <div data-testid="chart" data-streaming={String(streaming)}>
        {code}
      </div>
    )
  },
}))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const SOURCES: Source[] = [
  { id: 1, title: 'Policy', markdown: 'The policy says renewals need two approvals.' },
  { id: 2, title: 'Pricing', markdown: 'Prices rise 3% each year.' },
]

describe('Markdown blocks', () => {
  it('draws paragraphs, headings, emphasis and inline code', () => {
    render(<Markdown text={'# One\n\n## Two\n\n### Three\n\nSome **bold** and `code` here.'} />)
    expect(screen.getByRole('heading', { level: 1, name: 'One' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Two' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Three' })).toBeInTheDocument()
    expect(screen.getByText('bold').tagName).toBe('STRONG')
    expect(screen.getByText('code').tagName).toBe('CODE')
  })

  it('draws bulleted and numbered lists', () => {
    render(<Markdown text={'- a\n- b\n\n1. x\n2. y'} />)
    expect(screen.getAllByRole('list')).toHaveLength(2)
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
  })

  it('draws a table, with the alignment its columns ask for', () => {
    render(<Markdown text={'| Name | Qty |\n| :--- | ---: |\n| Apple | 3 |'} />)
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Qty' })).toHaveStyle({ textAlign: 'right' })
    expect(screen.getByRole('cell', { name: '3' })).toHaveStyle({ textAlign: 'right' })
  })

  it('draws a rule and a plain code block', () => {
    const { container } = render(<Markdown text={'Before\n\n---\n\n```js\nconst a = 1\n```'} />)
    expect(container.querySelector('hr')).toBeInTheDocument()
    expect(container.querySelector('pre')).toHaveTextContent('const a = 1')
  })

  it('sizes a code block down in the compact size', () => {
    const { container } = render(
      <UiSizeProvider value="compact">
        <Markdown text={'```\nx\n```\n\n| a |\n| - |\n| 1 |'} />
      </UiSizeProvider>,
    )
    expect(container.querySelector('pre')).toHaveClass('text-xs')
    expect(container.querySelector('table')).toHaveClass('text-ui-sm')
  })

  it('opens an ordinary link in a new tab', () => {
    render(<Markdown text="See [the docs](https://example.com/docs)." />)
    const link = screen.getByRole('link', { name: 'the docs' })
    expect(link).toHaveAttribute('href', 'https://example.com/docs')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noreferrer')
  })

  it('shows a caret while streaming, and not after', () => {
    const { rerender } = render(<Markdown text="Hello" streaming />)
    expect(screen.getByText('▍')).toBeInTheDocument()
    rerender(<Markdown text="Hello" />)
    expect(screen.queryByText('▍')).not.toBeInTheDocument()
  })
})

describe('Markdown quotes', () => {
  const quote = (props = {}) => {
    const { container } = render(<Markdown text="> A quotation" {...props} />)
    return container.querySelector('blockquote')!
  }

  it('is the library’s quote by default', () => {
    expect(quote()).toHaveClass('ui-turn-rail', 'pl-4', 'text-ink-soft', 'italic')
  })

  it('takes each part of the other look on its own', () => {
    expect(quote({ quoteRail: 'accent' })).toHaveClass('ui-turn-rail--accent')
    expect(quote({ quoteFont: 'regular' })).toHaveClass('text-ink')
    expect(quote({ quoteSpacing: 'roomy' })).toHaveClass('px-3.5', 'py-3')
    expect(quote({ quoteTint: true })).toHaveClass('bg-quote-tint')
  })
})

describe('Markdown citations', () => {
  it('turns a marker that matches a source into a chip, and opens it', async () => {
    const onCite = vi.fn()
    render(
      <Markdown
        text="Renewals need approval [1] and pricing rises [2]."
        sources={SOURCES}
        onCite={onCite}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Open reference 2' }))
    expect(onCite).toHaveBeenCalledWith(2)
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('works without an onCite', async () => {
    render(<Markdown text="Yes [1]." sources={SOURCES} />)
    await userEvent.click(screen.getByRole('button', { name: 'Open reference 1' }))
    expect(screen.getByRole('button', { name: 'Open reference 1' })).toBeInTheDocument()
  })

  it('leaves a bracketed number that is no source as plain text', () => {
    render(<Markdown text="A footnote [9] and [sic]." sources={SOURCES} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText(/footnote \[9\] and \[sic\]/)).toBeInTheDocument()
  })

  it('rewrites nothing without sources', () => {
    render(<Markdown text="Yes [1]." />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('hides a half-received marker at the end while streaming', () => {
    const { rerender } = render(<Markdown text="Yes [" sources={SOURCES} streaming />)
    expect(document.body).not.toHaveTextContent('[')
    rerender(<Markdown text="Yes [1" sources={SOURCES} streaming />)
    expect(document.body).not.toHaveTextContent('[1')
    rerender(<Markdown text="Yes [1" sources={SOURCES} />)
    expect(document.body).toHaveTextContent('[1')
  })

  it('leaves what is inside a fenced block alone', () => {
    const { container } = render(<Markdown text={'```\nA[1] --> B\n```'} sources={SOURCES} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(container.querySelector('pre')).toHaveTextContent('A[1] --> B')
  })

  it('shows the cited passage in a card, looked up when the pointer rests on the chip', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    render(<Markdown text="Yes [1]." sources={SOURCES} />)
    fireEvent.pointerEnter(screen.getByRole('button'), { pointerType: 'mouse' })
    act(() => {
      vi.advanceTimersByTime(180)
    })
    expect(screen.getByText('Open reference')).toBeInTheDocument()
    expect(screen.getByText('Policy', { selector: 'span.truncate' })).toBeInTheDocument()
  })
})

describe('Markdown highlights', () => {
  it('drops anything that could run or take over the page from a highlighted source', () => {
    const text = [
      'Hello world <sup>1</sup>',
      '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
      '<meta http-equiv="refresh" content="0;url=https://example.com">',
      '<style>body { display: none }</style>',
      '<img src="x" onerror="alert(1)">',
      '<a href="javascript:alert(1)">link</a>',
    ].join('\n\n')
    const highlights = [{ referenceNumber: 3, sections: [{ idx: 1, start: 0, end: 5 }] }]
    const { container } = render(<Markdown text={text} highlights={highlights} activeRef={3} />)

    expect(container.querySelector('mark[data-hl]')?.textContent).toBe('Hello')
    expect(container.querySelector('sup')).not.toBeNull()
    expect(container.querySelector('iframe, meta, style, script, [onerror]')).toBeNull()
    expect(container.innerHTML).not.toContain('javascript:')
  })

  const HIGHLIGHTS: Highlight[] = [
    { referenceNumber: 3, sections: [{ idx: 0, start: 6, end: 11 }] },
  ]

  it('marks the passages of the reference being read, and flags them for scrolling', () => {
    const { container } = render(
      <Markdown text="Hello world again" highlights={HIGHLIGHTS} activeRef={3} />,
    )
    const mark = container.querySelector('mark')!
    expect(mark).toHaveTextContent('world')
    expect(mark).toHaveAttribute('data-hl')
  })

  it('marks nothing for another reference, or without one', () => {
    const { container, rerender } = render(
      <Markdown text="Hello world again" highlights={HIGHLIGHTS} activeRef={4} />,
    )
    expect(container.querySelector('mark')).toBeNull()
    rerender(<Markdown text="Hello world again" highlights={HIGHLIGHTS} />)
    expect(container.querySelector('mark')).toBeNull()
  })
})

describe('Markdown diagrams', () => {
  const fence = (body: string) => '```mermaid\n' + body

  it('hands a diagram fence to the diagram renderer, without its closing line', () => {
    render(<Markdown text={fence('graph TD\nA-->B\n```')} />)
    expect(screen.getByTestId('mermaid')).toHaveTextContent(/graph TD\s*A-->B/)
    expect(screen.getByTestId('mermaid')).toHaveAttribute('data-streaming', 'false')
  })

  it('says a diagram is still arriving while it streams unclosed', () => {
    render(<Markdown text={fence('graph TD\nA-->B')} streaming />)
    expect(screen.getByTestId('mermaid')).toHaveAttribute('data-streaming', 'true')
  })

  it('says it is done once the closing line arrives, even while the answer streams on', () => {
    render(<Markdown text={fence('graph TD\nA-->B\n```\n\nMore text')} streaming />)
    expect(screen.getByTestId('mermaid')).toHaveAttribute('data-streaming', 'false')
  })
})

describe('Markdown charts', () => {
  const fence = (body: string) => '```chart\n' + body

  it('hands a chart fence to the chart block, without its closing line', () => {
    render(<Markdown text={fence('{"type": "heatmap"}\n```')} />)
    expect(screen.getByTestId('chart')).toHaveTextContent('{"type": "heatmap"}')
    expect(screen.getByTestId('chart')).toHaveAttribute('data-streaming', 'false')
    expect(screen.queryByTestId('mermaid')).not.toBeInTheDocument()
  })

  it('says a chart is still arriving while it streams unclosed', () => {
    render(<Markdown text={fence('{"type": "heatmap",')} streaming />)
    expect(screen.getByTestId('chart')).toHaveAttribute('data-streaming', 'true')
  })

  it('says it is done once the closing line arrives, even while the answer streams on', () => {
    render(<Markdown text={fence('{"type": "heatmap"}\n```\n\nMore text')} streaming />)
    expect(screen.getByTestId('chart')).toHaveAttribute('data-streaming', 'false')
  })

  it('hands the chart block the host’s wording and download controls', () => {
    const onDownload = vi.fn()
    const chart = {
      labels: { download: 'Save image' },
      download: 'my-chart',
      onDownload,
      downloadScale: 3,
      titleAlign: 'start' as const,
    }
    render(<Markdown text={fence('{"type": "heatmap"}\n```')} chart={chart} />)
    expect(chartProps.at(-1)).toEqual(chart)
    expect(chartProps.at(-1)?.onDownload).toBe(onDownload)
  })

  it('hands it nothing extra when the host gave nothing', () => {
    render(<Markdown text={fence('{"type": "heatmap"}\n```')} />)
    expect(chartProps.at(-1)).toEqual({})
  })

  it('never draws a json fence, even one shaped like a chart', () => {
    render(<Markdown text={'```json\n{"type": "heatmap"}\n```'} />)
    expect(screen.queryByTestId('chart')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'JSON code' })).toHaveValue('{"type": "heatmap"}')
  })
})

describe('Markdown JSON', () => {
  it('shows a json fence in the code editor, read only, without its closing line', () => {
    render(<Markdown text={'```json\n{ "open": 128 }\n```'} />)
    const code = screen.getByRole('textbox', { name: 'JSON code' })
    expect(code).toHaveValue('{ "open": 128 }')
    expect(code).toHaveAttribute('readonly')
    expect(screen.getByText('JSON', { selector: 'span' })).toBeInTheDocument()
  })

  it('copies exactly the JSON', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    render(<Markdown text={'```json\n{ "open": 128 }\n```'} />)
    await userEvent.click(screen.getByRole('button', { name: 'Copy JSON' }))
    expect(writeText).toHaveBeenCalledWith('{ "open": 128 }')
    vi.unstubAllGlobals()
  })

  it('does not flag JSON that does not parse: an answer may show an excerpt', () => {
    render(<Markdown text={'```json\n{ "open": 128, … }\n```'} />)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('textbox', { name: 'JSON code' })).not.toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('shows its text as it streams in', () => {
    render(<Markdown text={'```json\n{ "open": 12'} streaming />)
    expect(screen.getByRole('textbox', { name: 'JSON code' })).toHaveValue('{ "open": 12')
  })

  it('leaves code in other languages as a plain block', () => {
    render(<Markdown text={'```ts\nconst open = 128\n```'} />)
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.getByText('const open = 128').closest('pre')).toBeInTheDocument()
  })
})

describe('Markdown while it streams', () => {
  // Every streamed token renders Markdown again, and react-markdown reads each
  // entry of `components` as a component type. A type that is new each time
  // makes React throw away what it drew and draw it again — so a block inside
  // a list item or a quote lost its scroll, its find query and its focus on
  // every token.
  const fence = (indent: string) =>
    ['```json', '{ "open": 128 }', '```'].map((line) => indent + line).join('\n')

  const cases: [string, (tail: string) => string][] = [
    ['a list item', (tail) => `1. The config:\n\n${fence('   ')}\n\n2. Then ${tail}`],
    ['a quote', (tail) => `> The config:\n>\n${fence('> ')}\n\nThen ${tail}`],
    ['a nested list', (tail) => `- Outer\n  - Inner\n\n${fence('    ')}\n\n- Then ${tail}`],
  ]

  it.each(cases)('keeps a code block in %s mounted from one token to the next', (_, make) => {
    const { rerender } = render(<Markdown text={make('one')} streaming />)
    const field = screen.getByRole('textbox', { name: 'JSON code' })
    rerender(<Markdown text={make('one two')} streaming />)
    rerender(<Markdown text={make('one two three')} streaming />)
    expect(field.isConnected).toBe(true)
    expect(screen.getByRole('textbox', { name: 'JSON code' })).toBe(field)
  })

  it('keeps a citation chip mounted while the sentence around it grows', () => {
    const { rerender } = render(
      <Markdown text="Renewals need two approvals [1]." sources={SOURCES} streaming />,
    )
    const chip = screen.getByRole('button', { name: /1/ })
    rerender(<Markdown text="Renewals need two approvals [1]. And" sources={SOURCES} streaming />)
    expect(chip.isConnected).toBe(true)
  })

  it('keeps a table mounted while the rows below it arrive', () => {
    const table = (rows: string) => `| a | b |\n|---|---|\n${rows}`
    const { rerender } = render(<Markdown text={table('| 1 | 2 |')} streaming />)
    const cell = screen.getByText('1')
    rerender(<Markdown text={table('| 1 | 2 |\n| 3 | 4 |')} streaming />)
    expect(cell.isConnected).toBe(true)
  })
})

describe('Markdown task lists', () => {
  it('names each checkbox by its item', () => {
    render(<Markdown text={'- [x] Call Ana\n- [ ] Send the **policy**\n- A note'} />)
    expect(screen.getByRole('checkbox', { name: 'Call Ana' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Send the policy' })).not.toBeChecked()
    expect(screen.getAllByRole('checkbox')).toHaveLength(2)
  })
})
