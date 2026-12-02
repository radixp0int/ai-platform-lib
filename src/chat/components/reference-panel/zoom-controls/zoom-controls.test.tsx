import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { OriginalView } from '../useOriginalView'
import { ZoomControls } from './zoom-controls'

const view = (extra: Partial<OriginalView> = {}): OriginalView => ({
  node: null,
  zoom: 1,
  ready: true,
  canZoomIn: true,
  canZoomOut: true,
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  ...extra,
})

describe('ZoomControls', () => {
  it('shows the zoom as a percentage', () => {
    render(<ZoomControls view={view({ zoom: 1.25 })} />)
    expect(screen.getByText('125%')).toBeInTheDocument()
  })

  it('steps the zoom in and out', async () => {
    const v = view()
    render(<ZoomControls view={v} />)
    await userEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    await userEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(v.zoomIn).toHaveBeenCalledTimes(1)
    expect(v.zoomOut).toHaveBeenCalledTimes(1)
  })

  it('locks a button that cannot go further', () => {
    render(<ZoomControls view={view({ canZoomIn: false, canZoomOut: false })} />)
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled()
  })

  it('shows the page count when the file has one, and dims the figure until it is ready', () => {
    const { rerender } = render(<ZoomControls view={view({ pageLabel: 'Page 3 of 14' })} />)
    expect(screen.getByText('Page 3 of 14')).toBeInTheDocument()
    expect(screen.getByText('100%')).not.toHaveClass('opacity-40')
    rerender(<ZoomControls view={view({ ready: false })} />)
    expect(screen.queryByText(/Page/)).not.toBeInTheDocument()
    expect(screen.getByText('100%')).toHaveClass('opacity-40')
  })
})
