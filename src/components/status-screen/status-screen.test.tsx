import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StatusScreen } from './status-screen'

describe('StatusScreen', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('has a heading, a message and what can be done next', () => {
    render(
      <StatusScreen title="This page has moved" actions={<button type="button">Go</button>}>
        Your bookmarks still work.
      </StatusScreen>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'This page has moved' })).toBeVisible()
    expect(screen.getByText('Your bookmarks still work.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Go' })).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('announces the title and message together, and leaves the actions out of it', () => {
    render(
      <StatusScreen
        announce="alert"
        title="Export failed"
        actions={<button type="button">x</button>}
      >
        No file was made.
      </StatusScreen>,
    )
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Export failedNo file was made.')
    expect(alert).not.toContainElement(screen.getByRole('button'))
  })

  it('names a progress line', () => {
    render(<StatusScreen title="Working" progress="Preparing export" />)
    expect(screen.getByRole('progressbar', { name: 'Preparing export' })).toBeInTheDocument()
  })

  it('takes focus to its title only when asked', () => {
    const { unmount } = render(<StatusScreen title="Signed out" />)
    expect(document.body).toHaveFocus()
    unmount()
    render(<StatusScreen title="Signed out" focusTitle />)
    expect(screen.getByRole('heading', { name: 'Signed out' })).toHaveFocus()
  })

  it('copies the raw error and says so', () => {
    const writeText = vi.fn()
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    render(<StatusScreen title="Failed" details="ChunkLoadError (503)" />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy details', hidden: true }))
    expect(writeText).toHaveBeenCalledWith('ChunkLoadError (503)')
    expect(screen.getByRole('status', { hidden: true })).toHaveTextContent('Copied')
  })

  it('takes other words for the details, and draws none without an error', () => {
    const { rerender } = render(
      <StatusScreen title="Failed" details="boom" detailsLabels={{ details: 'What happened' }} />,
    )
    expect(screen.getByText('What happened')).toBeInTheDocument()
    rerender(<StatusScreen title="Failed" />)
    expect(screen.queryByText('Error details')).not.toBeInTheDocument()
  })
})
