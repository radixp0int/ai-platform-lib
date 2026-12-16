import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { elementToPng } from '../../lib/elementToPng'
import { saveBlob } from '../../lib/saveBlob'
import { UiSizeProvider } from '../../lib/uiSize'
import { SourceFigure } from './source-figure'

// A picture needs a browser to be drawn in; what is tested here is what the button does with one.
vi.mock('../../lib/elementToPng', () => ({ elementToPng: vi.fn() }))
vi.mock('../../lib/saveBlob', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/saveBlob')>()),
  saveBlob: vi.fn(),
}))

const SOURCE = 'graph TD\nA-->B'
const drawing = <p>the drawing</p>

describe('SourceFigure', () => {
  it('holds a placeholder with no controls while pending', () => {
    render(
      <SourceFigure label="Flowchart" source={SOURCE} status="pending" backdrop={<i>so far</i>} />,
    )
    expect(screen.getByRole('figure')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('figure')).toHaveTextContent('Flowchart')
    expect(screen.getByText('Drawing…')).toBeInTheDocument()
    expect(screen.getByText('so far')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('shows the note, then the source, when it failed', () => {
    render(<SourceFigure label="Flowchart" source={SOURCE} status="failed" note="Can’t draw it." />)
    expect(screen.getByText('Can’t draw it.')).toBeInTheDocument()
    expect(screen.getByText(/graph TD/).closest('pre')).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Copy source' })).toBeInTheDocument()
  })

  it('shows the drawing, then the source, then the drawing again', async () => {
    render(
      <SourceFigure label="Flowchart" source={SOURCE} status="drawn">
        {drawing}
      </SourceFigure>,
    )
    expect(screen.getByRole('figure')).not.toHaveAttribute('aria-busy')
    expect(screen.getByText('the drawing')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show source' }))
    expect(screen.queryByText('the drawing')).toBeNull()
    expect(screen.getByText(/graph TD/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show figure' })).toHaveTextContent('Figure')
    await userEvent.click(screen.getByRole('button', { name: 'Show figure' }))
    expect(screen.getByText('the drawing')).toBeInTheDocument()
  })

  it('offers each view beside the source, one at a time', async () => {
    render(
      <SourceFigure
        label="Heatmap"
        source={SOURCE}
        status="drawn"
        views={[{ id: 'table', label: 'Table', showLabel: 'Show table', render: () => 'cells' }]}
        labels={{ drawn: 'Chart', showDrawn: 'Show chart' }}
      >
        {drawing}
      </SourceFigure>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Show table' }))
    expect(screen.getByText('cells')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show chart' })).toHaveTextContent('Chart')
    // Straight from one view to another, without going back to the drawing.
    await userEvent.click(screen.getByRole('button', { name: 'Show source' }))
    expect(screen.queryByText('cells')).toBeNull()
    expect(screen.getByText(/graph TD/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show table' })).toHaveTextContent('Table')
  })

  it('writes the source smaller in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <SourceFigure label="Flowchart" source={SOURCE} status="failed" />
      </UiSizeProvider>,
    )
    expect(screen.getByText(/graph TD/).closest('pre')!.className).toContain('text-xs')
  })
})

describe('SourceFigure download', () => {
  const png = new Blob(['png'], { type: 'image/png' })
  const drawn = (props: Partial<Parameters<typeof SourceFigure>[0]> = {}) =>
    render(
      <SourceFigure
        label="Heatmap"
        source={SOURCE}
        status="drawn"
        download="Errors by day"
        {...props}
      >
        {drawing}
      </SourceFigure>,
    )
  const button = () => screen.getByRole('button', { name: 'Download as PNG' })

  beforeEach(() => {
    vi.mocked(elementToPng).mockReset().mockResolvedValue(png)
    vi.mocked(saveBlob).mockReset()
  })

  it('has no button unless it is given a name for the file', () => {
    drawn({ download: undefined })
    expect(screen.queryByRole('button', { name: 'Download as PNG' })).toBeNull()
  })

  it('puts the button beside copy, after the views', () => {
    drawn()
    const names = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    expect(names).toEqual(['Show source', 'Download as PNG', 'Copy source'])
  })

  it('saves a picture of the drawing, named for the title', async () => {
    drawn()
    await userEvent.click(button())
    await waitFor(() => expect(saveBlob).toHaveBeenCalledWith('errors-by-day.png', png))
    const [node] = vi.mocked(elementToPng).mock.calls[0]
    // The drawing, not the frame with its caption and buttons.
    expect(node).toContainElement(screen.getByText('the drawing'))
    expect(node).not.toContainElement(screen.getByRole('button', { name: 'Show source' }))
  })

  it('paints the figure’s own surface behind it, and leaves tooltips out', async () => {
    drawn()
    document.querySelector('figure')!.style.setProperty('--code-block-solid', '#eef1f5')
    await userEvent.click(button())
    await waitFor(() => expect(elementToPng).toHaveBeenCalled())
    const [, options] = vi.mocked(elementToPng).mock.calls[0]
    expect(options?.background).toBe('#eef1f5')
    const tip = document.createElement('div')
    tip.setAttribute('data-tooltip', '')
    const aloud = document.createElement('div')
    aloud.setAttribute('aria-live', 'polite')
    expect(options?.skip?.(tip)).toBe(true)
    expect(options?.skip?.(aloud)).toBe(true)
    expect(options?.skip?.(document.createElement('div'))).toBe(false)
  })

  it('says it is saved, then goes back to its name', async () => {
    drawn()
    await userEvent.click(button())
    expect(await screen.findByRole('button', { name: 'Downloaded' })).toBeInTheDocument()
    expect(screen.getAllByRole('status').map((s) => s.textContent)).toContain('Downloaded')
  })

  it('says so when the picture cannot be made, and saves nothing', async () => {
    vi.mocked(elementToPng).mockRejectedValue(new Error('no'))
    drawn()
    await userEvent.click(button())
    expect(
      await screen.findByRole('button', { name: 'Couldn’t save the image' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('status').map((s) => s.textContent)).toContain(
      'Couldn’t save the image',
    )
    expect(saveBlob).not.toHaveBeenCalled()
  })

  it('is off while another view shows, since there is no drawing to take', async () => {
    drawn()
    await userEvent.click(screen.getByRole('button', { name: 'Show source' }))
    expect(button()).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Show figure' }))
    expect(button()).toBeEnabled()
  })

  it('takes the host’s words', () => {
    drawn({ labels: { download: 'Save chart' } })
    expect(screen.getByRole('button', { name: 'Save chart' })).toBeInTheDocument()
  })

  it('is not offered while pending, or once it failed', () => {
    const { rerender } = drawn({ status: 'pending' })
    expect(screen.queryByRole('button', { name: 'Download as PNG' })).toBeNull()
    rerender(<SourceFigure label="Heatmap" source={SOURCE} status="failed" download="x" />)
    expect(screen.queryByRole('button', { name: 'Download as PNG' })).toBeNull()
  })

  it('has no button for `false`', () => {
    drawn({ download: false })
    expect(screen.queryByRole('button', { name: 'Download as PNG' })).toBeNull()
  })

  it('hands the host the picture, and lets it keep the file', async () => {
    const onDownload = vi.fn(() => false as const)
    drawn({ onDownload })
    await userEvent.click(button())
    await waitFor(() => expect(onDownload).toHaveBeenCalled())
    expect(onDownload).toHaveBeenCalledWith(
      png,
      expect.objectContaining({ name: 'Errors by day', fileName: 'errors-by-day.png' }),
    )
    expect(saveBlob).not.toHaveBeenCalled()
  })

  it('takes the host’s scale, colour and exclusions over its own', async () => {
    const onDownloadError = vi.fn()
    vi.mocked(elementToPng).mockRejectedValue(new Error('no'))
    drawn({
      downloadScale: 1,
      downloadBackground: 'transparent',
      downloadExclude: () => true,
      onDownloadError,
    })
    document.querySelector('figure')!.style.setProperty('--code-block-solid', '#eef1f5')
    await userEvent.click(button())
    await waitFor(() => expect(onDownloadError).toHaveBeenCalled())
    const [, options] = vi.mocked(elementToPng).mock.calls[0]
    expect(options?.scale).toBe(1)
    expect(options?.background).toBe('transparent')
    expect(options?.skip?.(document.createElement('div'))).toBe(true)
  })
})
