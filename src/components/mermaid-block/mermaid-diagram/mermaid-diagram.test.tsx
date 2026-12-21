import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderMermaidSVG } from 'beautiful-mermaid'
import MermaidDiagram from './mermaid-diagram'
import { UiSizeProvider } from '../../../lib/uiSize'

vi.mock('beautiful-mermaid', () => ({ renderMermaidSVG: vi.fn() }))
beforeEach(() => {
  vi.mocked(renderMermaidSVG).mockReset().mockReturnValue('<svg><text>Safe diagram</text></svg>')
})
afterEach(() => vi.useRealTimers())
const code = 'flowchart TD\nA --> B'
describe('MermaidDiagram', () => {
  it('keeps diagrams free of font imports and gives each SVG its own marker ids', () => {
    vi.mocked(renderMermaidSVG).mockReturnValue(
      `<svg xmlns="http://www.w3.org/2000/svg"><style>@import url('https://fonts.googleapis.com/css2?family=Test'); text { font-family: 'Test'; }</style><defs><marker id="arrowhead" /></defs><path marker-end="url(#arrowhead)" /></svg>`,
    )
    const { container } = render(
      <>
        <MermaidDiagram code={code} />
        <MermaidDiagram code={code} />
      </>,
    )
    const svgs = [...container.querySelectorAll('svg')].filter((svg) => svg.querySelector('marker'))
    expect(svgs).toHaveLength(2)
    const ids = svgs.map((svg) => svg.querySelector('marker')!.id)
    expect(new Set(ids).size).toBe(2)
    for (const [index, svg] of svgs.entries()) {
      expect(svg.querySelector('style')?.textContent).not.toContain('@import')
      expect(svg.querySelector('path')).toHaveAttribute('marker-end', `url(#${ids[index]})`)
    }
  })

  it('renders real Mermaid output without a font request', async () => {
    const actual = await vi.importActual<typeof import('beautiful-mermaid')>('beautiful-mermaid')
    vi.mocked(renderMermaidSVG).mockImplementation(actual.renderMermaidSVG)
    const { container } = render(<MermaidDiagram code={code} />)
    const svg = container.querySelector('[role=img] svg')
    expect(svg?.querySelector('marker')).not.toBeNull()
    expect(svg?.textContent).not.toContain('@import')
    const marker = svg!.querySelector('marker')!
    expect(marker.id).toMatch(/^mermaid-/)
  })

  it('keeps class members in the code font and the rest in the brand font', async () => {
    const actual = await vi.importActual<typeof import('beautiful-mermaid')>('beautiful-mermaid')
    vi.mocked(renderMermaidSVG).mockImplementation(actual.renderMermaidSVG)
    const { container } = render(
      <MermaidDiagram code={'classDiagram\nclass Run {\n  +String id\n  +start()\n}'} />,
    )
    const svg = container.querySelector('[role=img] svg')!
    const css = svg.querySelector('style')!.textContent
    expect(svg.querySelector('.mono')).not.toBeNull()
    expect(css).toMatch(/\.mono\s*\{\s*font-family:\s*var\(--font-mono/)
    expect(css).toMatch(/text\s*\{\s*font-family:\s*var\(--font-brand\)/)
  })

  it('sanitizes untrusted SVG, toggles source and copies the original source', async () => {
    vi.mocked(renderMermaidSVG).mockReturnValue(
      '<svg><script>alert(1)</script><a href="javascript:alert(1)"><rect fill="url(j a v a s c r i p t:alert(1))" onclick="alert(1)" /></a><text>Safe diagram</text></svg>',
    )
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    const { container } = render(<MermaidDiagram code={code} label="Review flow" />)
    const drawing = screen.getByRole('img', { name: 'Review flow' })
    expect(drawing.querySelector('script')).toBeNull()
    expect(drawing.querySelector('rect')).not.toHaveAttribute('onclick')
    expect(drawing.querySelector('rect')).not.toHaveAttribute('fill')
    expect(drawing.querySelector('a')).not.toHaveAttribute('href')
    fireEvent.click(screen.getByRole('button', { name: 'Show diagram source' }))
    expect(container.querySelector('pre code')).toHaveTextContent('flowchart TD')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show diagram' }))
    fireEvent.click(screen.getByRole('button', { name: 'Copy diagram source' }))
    expect(writeText).toHaveBeenCalledWith(code)
    await screen.findByRole('button', { name: 'Copied' })
  })
  it('explains unsupported types and parser failures with readable source', () => {
    const { rerender, container } = render(
      <UiSizeProvider value="compact">
        <MermaidDiagram code={'pie\n"A": 1'} />
      </UiSizeProvider>,
    )
    expect(
      screen.getByText('This pie chart can’t be drawn here yet, so here is its source.'),
    ).toBeInTheDocument()
    expect(container.querySelector('pre')).toHaveClass('text-xs')
    vi.mocked(renderMermaidSVG).mockImplementation(() => {
      throw new Error('Parser internals')
    })
    rerender(<MermaidDiagram code={code} />)
    expect(
      screen.getByText('This diagram has an error, so here is its source.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Parser internals')).not.toBeInTheDocument()
  })
  it('paces complete streaming lines, holds the previous drawing through errors and finishes immediately', () => {
    vi.useFakeTimers()
    vi.setSystemTime(10000)
    const { rerender, container } = render(
      <MermaidDiagram code="flowchart TD" streaming previewIntervalMs={100} />,
    )
    expect(screen.getByText('Drawing diagram…')).toBeInTheDocument()
    expect(renderMermaidSVG).not.toHaveBeenCalled()
    rerender(<MermaidDiagram code={`${code}\nC`} streaming previewIntervalMs={100} />)
    act(() => vi.advanceTimersByTime(0))
    expect(renderMermaidSVG).toHaveBeenLastCalledWith(code, expect.anything())
    expect(container.querySelector('svg text')).toHaveTextContent('Safe diagram')
    vi.mocked(renderMermaidSVG).mockImplementationOnce(() => {
      throw new Error('Incomplete edge')
    })
    rerender(<MermaidDiagram code={`${code}\nC -->\n`} streaming previewIntervalMs={100} />)
    act(() => vi.advanceTimersByTime(100))
    expect(container.querySelector('svg text')).toHaveTextContent('Safe diagram')
    vi.mocked(renderMermaidSVG).mockReturnValue('<svg><text>New frame</text></svg>')
    rerender(<MermaidDiagram code={`${code}\nC --> D\n`} streaming previewIntervalMs={100} />)
    act(() => vi.advanceTimersByTime(100))
    expect(container.querySelectorAll('svg')).toHaveLength(2)
    rerender(<MermaidDiagram code={`${code}\nC --> D`} />)
    expect(screen.getByRole('img', { name: 'Flowchart' })).toHaveTextContent('New frame')
  })
})
