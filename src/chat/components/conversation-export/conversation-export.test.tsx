import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConversationExport } from './conversation-export'
import { EXPORT_FORMATS, type ConversationTranscript } from './transcript'

const transcript: ConversationTranscript = {
  title: 'Ticket history',
  messages: [{ id: 1, role: 'user', content: 'How many tickets?' }],
}

describe('ConversationExport', () => {
  it('hides the menu for an empty chat or an empty allowlist', () => {
    const { rerender } = render(<ConversationExport {...transcript} formats={[]} />)
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<ConversationExport {...transcript} messages={[]} formats={EXPORT_FORMATS} />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('overrides fields independently and keeps a usable label when blank', () => {
    render(
      <ConversationExport
        {...transcript}
        formats={EXPORT_FORMATS}
        wording={{
          copy: { hint: 'Copy all messages.' },
          pdf: { label: 'Print chat' },
          diagnostics: { label: '  ', hint: '' },
        }}
      />,
    )
    fireEvent.click(screen.getByRole('button'))
    const items = screen.getAllByRole('menuitem')
    expect(items[0]).toHaveTextContent('Print chat')
    expect(items[0]).toHaveTextContent('Choose a printer or save a PDF.')
    expect(items[1]).toHaveTextContent('Copy conversation')
    expect(items[1]).toHaveTextContent('Copy all messages.')
    expect(items[2].textContent).toBe('Download diagnostics')
  })

  it('disables export while a response is in progress', () => {
    const { rerender } = render(
      <ConversationExport {...transcript} formats={EXPORT_FORMATS} busy />,
    )
    expect(screen.getByRole('button')).toBeDisabled()
    rerender(
      <ConversationExport
        {...transcript}
        formats={EXPORT_FORMATS}
        messages={[{ id: 2, role: 'assistant', content: 'So far', streaming: true }]}
      />,
    )
    expect(screen.getByRole('button')).toBeDisabled()
    rerender(<ConversationExport {...transcript} formats={EXPORT_FORMATS} />)
    expect(screen.getByRole('button')).toBeEnabled()
  })

  it('discards an open menu when permissions change', () => {
    const { rerender } = render(<ConversationExport {...transcript} formats={EXPORT_FORMATS} />)
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getAllByRole('menuitem')).toHaveLength(3)
    rerender(<ConversationExport {...transcript} formats={['copy']} />)
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('menuitem')).toHaveTextContent('Copy conversation')
  })
})

describe('Export actions', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  function choose(name: RegExp) {
    render(<ConversationExport {...transcript} formats={EXPORT_FORMATS} />)
    fireEvent.click(screen.getByRole('button'))
    fireEvent.click(screen.getByRole('menuitem', { name }))
  }

  it('copies the visible transcript and closes the menu', () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    choose(/Copy conversation/)
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('You\nHow many tickets?'))
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('releases the diagnostics blob after starting the download', () => {
    vi.useFakeTimers()
    const revokeObjectURL = vi.fn()
    const createObjectURL = vi.fn(() => 'blob:example')
    vi.stubGlobal(
      'URL',
      class extends URL {
        static createObjectURL = createObjectURL
        static revokeObjectURL = revokeObjectURL
      },
    )
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    choose(/Download diagnostics/)
    expect(click.mock.instances[0]).toHaveProperty('href', 'blob:example')
    expect(createObjectURL).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'application/json' }),
    )
    expect(revokeObjectURL).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1000)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:example')
  })

  it('prints only the transcript and removes the frame after printing', async () => {
    choose(/Print/)
    const frame = screen.getByTitle('Print conversation') as HTMLIFrameElement
    const target = frame.contentWindow!
    Object.defineProperty(target.document, 'fonts', { value: { ready: Promise.resolve() } })
    const print = vi.spyOn(target, 'print').mockImplementation(() => {})
    await waitFor(() => expect(print).toHaveBeenCalledOnce())
    expect(target.document.body.textContent).toContain('How many tickets?')
    expect(target.document.body.querySelector('button')).toBeNull()
    fireEvent(target, new Event('afterprint'))
    expect(frame).not.toBeInTheDocument()
  })
})
