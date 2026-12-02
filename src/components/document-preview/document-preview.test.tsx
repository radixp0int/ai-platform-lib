import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseAsync, renderDocument } from 'docx-preview'
import { DocumentPreview } from './document-preview'

vi.mock('docx-preview', () => ({ parseAsync: vi.fn(), renderDocument: vi.fn() }))
beforeEach(() => {
  vi.mocked(parseAsync)
    .mockReset()
    .mockResolvedValue({} as Awaited<ReturnType<typeof parseAsync>>)
  vi.mocked(renderDocument)
    .mockReset()
    .mockImplementation(async () => {
      const sheet = document.createElement('section')
      sheet.textContent = 'Contract contents'
      return [sheet]
    })
})

describe('DocumentPreview', () => {
  it('loads a Word file lazily, reports success and uses current callbacks for the next document', async () => {
    const onLoad = vi.fn(),
      nextLoad = vi.fn()
    const source = new ArrayBuffer(8)
    const { rerender } = render(
      <DocumentPreview src={source} kind="docx" title="Contract" onLoad={onLoad} />,
    )
    expect(screen.getByRole('group', { name: 'Original document: Contract' })).toHaveAttribute(
      'tabindex',
      '0',
    )
    await screen.findByText('Contract contents')
    expect(onLoad).toHaveBeenCalledWith({})
    rerender(<DocumentPreview src={new ArrayBuffer(4)} kind="docx" onLoad={nextLoad} />)
    await waitFor(() => expect(nextLoad).toHaveBeenCalledWith({}))
    expect(onLoad).toHaveBeenCalledOnce()
    expect(screen.getByRole('group', { name: 'Original document' })).toBeInTheDocument()
  })
  it('explains a failed URL load, links to the original and remounts the renderer on retry', async () => {
    const failure = new Error('Unreadable file'),
      onError = vi.fn()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 404, statusText: 'Not found' }),
    )
    render(<DocumentPreview src="/contract.docx" kind="docx" onError={onError} />)
    await screen.findByRole('alert')
    expect(onError.mock.calls[0][0]).toEqual(new Error('404 Not found'))
    expect(screen.getByRole('link', { name: 'Open original' })).toHaveAttribute(
      'href',
      '/contract.docx',
    )
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      blob: async () => new Blob(['doc']),
    } as Response)
    vi.mocked(parseAsync).mockRejectedValueOnce(failure)
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(onError).toHaveBeenLastCalledWith(failure))
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await screen.findByText('Contract contents')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    vi.unstubAllGlobals()
  })
  it('offers no original link for bytes and accepts a custom retry and loading view', async () => {
    const failure = new Error('Bad document')
    vi.mocked(parseAsync).mockRejectedValueOnce(failure)
    const { rerender } = render(<DocumentPreview src={new ArrayBuffer(2)} kind="docx" />)
    await screen.findByRole('alert')
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('The original didn’t load.')).toBeInTheDocument()
    vi.mocked(parseAsync).mockRejectedValueOnce(failure)
    rerender(
      <DocumentPreview
        src={new ArrayBuffer(3)}
        kind="docx"
        renderLoading={() => <p>Preparing preview</p>}
        renderError={({ error, retry }) => (
          <button onClick={retry}>{(error as Error).message}</button>
        )}
      />,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Bad document' }))
    await screen.findByText('Contract contents')
  })
  it('reports a failed load callback and recovers when the source changes', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const onLoad = vi.fn().mockImplementationOnce(() => {
      throw new Error('Load callback failed')
    })
    const { rerender } = render(
      <DocumentPreview src={new ArrayBuffer(1)} kind="docx" onLoad={onLoad} />,
    )
    await screen.findByRole('alert')
    rerender(<DocumentPreview src={new ArrayBuffer(2)} kind="docx" />)
    await screen.findByText('Contract contents')
  })
})
