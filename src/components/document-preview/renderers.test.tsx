import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildPresentation, parseZipLazyMedia, renderSlide } from '@aiden0z/pptx-renderer'
import DocxDocument from './docx-document/docx-document'
import PptxDocument from './pptx-document/pptx-document'
import PdfDocument from './pdf-document/pdf-document'
import { parseAsync, renderDocument } from 'docx-preview'
import type { DocumentRendererProps } from './types'

const pdf = vi.hoisted(() => ({ getPage: vi.fn() }))
vi.mock('react-pdf', () => ({
  pdfjs: { GlobalWorkerOptions: {} },
  Document: ({
    children,
    file,
    onLoadSuccess,
    onLoadError,
  }: {
    children: React.ReactNode
    file: unknown
    onLoadSuccess: (pdf: unknown) => void
    onLoadError: (error: Error) => void
  }) => (
    <div>
      <span>
        {file instanceof Blob ? 'Blob PDF' : typeof file === 'string' ? file : 'Byte PDF'}
      </span>
      <button onClick={() => onLoadSuccess({ numPages: 3, getPage: pdf.getPage })}>Load PDF</button>
      <button onClick={() => onLoadError(new Error('PDF failed'))}>Fail PDF</button>
      {children}
    </div>
  ),
  Page: ({ pageNumber, width }: { pageNumber: number; width: number }) => (
    <p>
      PDF page {pageNumber} at {width}
    </p>
  ),
}))
vi.mock('@aiden0z/pptx-renderer', () => ({
  buildPresentation: vi.fn(),
  parseZipLazyMedia: vi.fn(),
  renderSlide: vi.fn(),
  RECOMMENDED_ZIP_LIMITS: { maxEntries: 100 },
}))
vi.mock('docx-preview', () => ({ parseAsync: vi.fn(), renderDocument: vi.fn() }))
const dispose = vi.fn()
function props(src: DocumentRendererProps['src'] = new ArrayBuffer(8)): DocumentRendererProps {
  const scroller = document.createElement('div')
  Object.defineProperties(scroller, { clientWidth: { value: 432 }, clientHeight: { value: 500 } })
  return {
    src,
    scroller,
    zoom: 1,
    pending: <p>Loading</p>,
    onLoad: vi.fn(),
    onPageChange: vi.fn(),
    onError: vi.fn(),
  }
}
beforeEach(() => {
  vi.clearAllMocks()
  pdf.getPage.mockResolvedValue({ getViewport: () => ({ width: 400, height: 600 }) })
  vi.mocked(parseAsync).mockResolvedValue({} as Awaited<ReturnType<typeof parseAsync>>)
  vi.mocked(renderDocument).mockImplementation(async () => {
    const el = document.createElement('p')
    el.textContent = 'Word contents'
    return [el]
  })
  vi.mocked(parseZipLazyMedia).mockResolvedValue(
    {} as Awaited<ReturnType<typeof parseZipLazyMedia>>,
  )
  vi.mocked(buildPresentation).mockReturnValue({
    width: 800,
    height: 600,
    slides: [{}, {}],
  } as ReturnType<typeof buildPresentation>)
  vi.mocked(renderSlide).mockImplementation(() => {
    const element = document.createElement('div')
    element.textContent = 'Slide contents'
    return { element, dispose, ready: Promise.resolve(), [Symbol.dispose]: dispose } as ReturnType<
      typeof renderSlide
    >
  })
})

describe('document renderers', () => {
  it.each([new ArrayBuffer(8), '/file.pdf', new Blob(['pdf'])])(
    'loads PDF sheets from %s and reports page count',
    async (src) => {
      const p = props(src)
      const { rerender } = render(<PdfDocument {...p} />)
      fireEvent.click(screen.getByRole('button', { name: 'Load PDF' }))
      await screen.findByText('PDF page 1 at 400')
      expect(p.onLoad).toHaveBeenCalledWith({ pageCount: 3 })
      await waitFor(() => expect(p.onPageChange).toHaveBeenCalledWith(1))
      rerender(<PdfDocument {...p} zoom={2} />)
      expect(screen.getByText('PDF page 1 at 800')).toBeInTheDocument()
    },
  )
  it('reports PDF load and first-page failures', async () => {
    const p = props()
    render(<PdfDocument {...p} />)
    fireEvent.click(screen.getByRole('button', { name: 'Fail PDF' }))
    expect(p.onError).toHaveBeenCalledWith(new Error('PDF failed'))
    pdf.getPage.mockRejectedValueOnce(new Error('Page failed'))
    fireEvent.click(screen.getByRole('button', { name: 'Load PDF' }))
    await waitFor(() => expect(p.onError).toHaveBeenLastCalledWith(new Error('Page failed')))
  })
  it('renders Word content and aborts stale loads on unmount', async () => {
    const p = props()
    const { unmount } = render(<DocxDocument {...p} />)
    await screen.findByText('Word contents')
    expect(p.onLoad).toHaveBeenCalledWith({})
    unmount()
    let finish!: (nodes: HTMLElement[]) => void
    vi.mocked(renderDocument).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    const next = props()
    const stale = render(<DocxDocument {...next} />)
    await waitFor(() => expect(finish).toBeTypeOf('function'))
    stale.unmount()
    finish([])
    await Promise.resolve()
    expect(next.onLoad).not.toHaveBeenCalled()
  })
  it('ignores a Word parse failure after unmount', async () => {
    let reject!: (error: Error) => void
    vi.mocked(parseAsync).mockImplementationOnce(
      () =>
        new Promise((_, fail) => {
          reject = fail
        }),
    )
    const p = props(),
      view = render(<DocxDocument {...p} />)
    view.unmount()
    reject(new Error('Stale failure'))
    await Promise.resolve()
    await Promise.resolve()
    expect(p.onError).not.toHaveBeenCalled()
  })
  it.each(['bytes', 'url', 'blob'])(
    'loads PowerPoint %s, sizes slides and disposes them',
    async (kind) => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }),
      )
      const blob = new Blob(['pptx'])
      Object.defineProperty(blob, 'arrayBuffer', { value: async () => new ArrayBuffer(4) })
      const p = props(kind === 'url' ? '/deck.pptx' : kind === 'blob' ? blob : new ArrayBuffer(4))
      const { unmount } = render(<PptxDocument {...p} />)
      await screen.findAllByText('Slide contents')
      expect(p.onLoad).toHaveBeenCalledWith({ pageCount: 2 })
      expect(parseZipLazyMedia).toHaveBeenCalledWith(expect.any(ArrayBuffer), { maxEntries: 100 })
      expect(renderSlide).toHaveBeenCalledWith(expect.anything(), expect.anything(), {
        pdfjs: false,
      })
      unmount()
      expect(dispose).toHaveBeenCalledTimes(2)
      vi.unstubAllGlobals()
    },
  )
  it('reports failed PowerPoint downloads and parse errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 403, statusText: 'Forbidden' }),
    )
    const p = props('/deck.pptx'),
      view = render(<PptxDocument {...p} />)
    await waitFor(() => expect(p.onError).toHaveBeenCalledWith(new Error('403 Forbidden')))
    view.unmount()
    vi.mocked(parseZipLazyMedia).mockRejectedValueOnce(new Error('Invalid zip'))
    const next = props()
    render(<PptxDocument {...next} />)
    await waitFor(() => expect(next.onError).toHaveBeenCalledWith(new Error('Invalid zip')))
    vi.unstubAllGlobals()
  })
  it('leaves a failed slide blank without losing the rest of the deck', async () => {
    vi.mocked(renderSlide).mockImplementationOnce(() => {
      throw new Error('Bad slide')
    })
    const p = props()
    render(<PptxDocument {...p} />)
    await screen.findByText('Slide contents')
    expect(p.onError).not.toHaveBeenCalled()
    expect(p.onLoad).toHaveBeenCalledWith({ pageCount: 2 })
  })
})
