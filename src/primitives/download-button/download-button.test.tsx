import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { elementToPng } from '../../lib/elementToPng'
import { saveBlob } from '../../lib/saveBlob'
import { DownloadButton } from './download-button'

// A picture needs a browser to be drawn in; what is tested here is what the button does with one.
vi.mock('../../lib/elementToPng', () => ({ elementToPng: vi.fn() }))
vi.mock('../../lib/saveBlob', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/saveBlob')>()),
  saveBlob: vi.fn(),
}))

const png = new Blob(['png'], { type: 'image/png' })
const button = () => screen.getByRole('button', { name: 'Download as PNG' })

beforeEach(() => {
  vi.mocked(elementToPng).mockReset().mockResolvedValue(png)
  vi.mocked(saveBlob).mockReset()
})

describe('DownloadButton', () => {
  it('saves a picture of its target, named for the file and ending in .png', async () => {
    const target = { current: null as HTMLElement | null }
    render(
      <>
        <div ref={(el) => void (target.current = el)}>the chart</div>
        <DownloadButton target={target} name="Questions per day" />
      </>,
    )
    await userEvent.click(button())
    await waitFor(() => expect(saveBlob).toHaveBeenCalledWith('questions-per-day.png', png))
    expect(vi.mocked(elementToPng).mock.calls[0][0]).toBe(target.current)
  })

  it('finds a target from the button, for a host with no ref to give', async () => {
    render(
      <section aria-label="card">
        <p>inside</p>
        <DownloadButton target={(b) => b.closest('section')} name="x" />
      </section>,
    )
    await userEvent.click(button())
    await waitFor(() => expect(elementToPng).toHaveBeenCalled())
    expect(vi.mocked(elementToPng).mock.calls[0][0]).toBe(screen.getByRole('region'))
  })

  it('does nothing when there is nothing to take', async () => {
    render(<DownloadButton target={() => null} name="x" />)
    await userEvent.click(button())
    expect(elementToPng).not.toHaveBeenCalled()
    expect(button()).toBeEnabled()
  })

  it('paints the first solid background at or above the target behind the picture', async () => {
    render(
      <div style={{ backgroundColor: 'rgb(238, 241, 245)' }}>
        <div style={{ backgroundColor: 'rgba(0, 0, 0, 0)' }}>
          <p>chart</p>
          <DownloadButton target={(b) => b.parentElement} name="x" />
        </div>
      </div>,
    )
    await userEvent.click(button())
    await waitFor(() => expect(elementToPng).toHaveBeenCalled())
    expect(vi.mocked(elementToPng).mock.calls[0][1]?.background).toBe('rgb(238, 241, 245)')
  })

  it('passes over a see-through tint rather than painting it', async () => {
    render(
      <div style={{ backgroundColor: 'rgb(255, 255, 255)' }}>
        <div style={{ backgroundColor: 'rgba(10, 20, 30, 0.08)' }}>
          <DownloadButton target={(b) => b.parentElement} name="x" />
        </div>
      </div>,
    )
    await userEvent.click(button())
    await waitFor(() => expect(elementToPng).toHaveBeenCalled())
    expect(vi.mocked(elementToPng).mock.calls[0][1]?.background).toBe('rgb(255, 255, 255)')
  })

  it('takes a colour, or a way to work one out, instead', async () => {
    const { unmount } = render(
      <DownloadButton target={(b) => b.parentElement} name="x" background="#fafafa" />,
    )
    await userEvent.click(button())
    await waitFor(() => expect(elementToPng).toHaveBeenCalledTimes(1))
    expect(vi.mocked(elementToPng).mock.calls[0][1]?.background).toBe('#fafafa')
    unmount()
    render(<DownloadButton target={(b) => b.parentElement} name="x" background={() => '#101010'} />)
    await userEvent.click(button())
    await waitFor(() => expect(elementToPng).toHaveBeenCalledTimes(2))
    expect(vi.mocked(elementToPng).mock.calls[1][1]?.background).toBe('#101010')
  })

  it('leaves out tooltips, what is read aloud, what is marked, and itself', async () => {
    render(<DownloadButton target={(b) => b.parentElement} name="x" />)
    const self = button()
    await userEvent.click(self)
    await waitFor(() => expect(elementToPng).toHaveBeenCalled())
    const skip = vi.mocked(elementToPng).mock.calls[0][1]!.skip!
    const el = (attr?: string) => {
      const node = document.createElement('div')
      if (attr) node.setAttribute(attr, '')
      return node
    }
    expect(skip(el('data-tooltip'))).toBe(true)
    expect(skip(el('aria-live'))).toBe(true)
    expect(skip(el('data-export-skip'))).toBe(true)
    expect(skip(el())).toBe(false)
    expect(skip(self)).toBe(true)
  })

  it('says it is saved, then goes back to its name', async () => {
    render(<DownloadButton target={(b) => b.parentElement} name="x" />)
    await userEvent.click(button())
    expect(await screen.findByRole('button', { name: 'Downloaded' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Downloaded')
  })

  it('says so when the picture cannot be made, tells the host, and saves nothing', async () => {
    const failure = new Error('no')
    vi.mocked(elementToPng).mockRejectedValue(failure)
    const onDownload = vi.fn()
    const onDownloadError = vi.fn()
    render(
      <DownloadButton
        target={(b) => b.parentElement}
        name="x"
        onDownload={onDownload}
        onDownloadError={onDownloadError}
      />,
    )
    await userEvent.click(button())
    expect(
      await screen.findByRole('button', { name: 'Couldn’t save the image' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Couldn’t save the image')
    expect(saveBlob).not.toHaveBeenCalled()
    expect(onDownload).not.toHaveBeenCalled()
    expect(onDownloadError).toHaveBeenCalledWith(failure)
  })

  it('hands the host the picture and its details before the file is saved', async () => {
    const order: string[] = []
    vi.mocked(saveBlob).mockImplementation(() => void order.push('saved'))
    const onDownload = vi.fn(() => void order.push('hook'))
    const { container } = render(
      <section>
        <DownloadButton
          target={(b) => b.closest('section')}
          name="Errors by day"
          onDownload={onDownload}
        />
      </section>,
    )
    await userEvent.click(button())
    await screen.findByRole('button', { name: 'Downloaded' })
    expect(onDownload).toHaveBeenCalledWith(png, {
      name: 'Errors by day',
      fileName: 'errors-by-day.png',
      target: container.querySelector('section'),
    })
    expect(order).toEqual(['hook', 'saved'])
  })

  it('leaves the saving to the host when the hook returns false', async () => {
    const onDownload = vi.fn(() => false as const)
    render(<DownloadButton target={(b) => b.parentElement} name="x" onDownload={onDownload} />)
    await userEvent.click(button())
    await waitFor(() => expect(onDownload).toHaveBeenCalled())
    expect(saveBlob).not.toHaveBeenCalled()
    // Back to rest at once, with nothing said: what happens next is the host's to show.
    await waitFor(() => expect(button()).toBeEnabled())
    expect(screen.getByRole('status')).toBeEmpty()
  })

  it('waits for a hook that returns a promise, and saves unless it says false', async () => {
    let finish!: (keep?: boolean) => void
    const onDownload = vi.fn(() => new Promise<boolean | void>((resolve) => (finish = resolve)))
    render(<DownloadButton target={(b) => b.parentElement} name="x" onDownload={onDownload} />)
    await userEvent.click(button())
    await waitFor(() => expect(onDownload).toHaveBeenCalled())
    expect(button()).toBeDisabled()
    expect(saveBlob).not.toHaveBeenCalled()
    finish()
    await screen.findByRole('button', { name: 'Downloaded' })
    expect(saveBlob).toHaveBeenCalledWith('x.png', png)
  })

  it('counts a hook that throws or rejects as a failure, and saves nothing', async () => {
    const failure = new Error('upload failed')
    const onDownloadError = vi.fn()
    render(
      <DownloadButton
        target={(b) => b.parentElement}
        name="x"
        onDownload={() => Promise.reject(failure)}
        onDownloadError={onDownloadError}
      />,
    )
    await userEvent.click(button())
    expect(
      await screen.findByRole('button', { name: 'Couldn’t save the image' }),
    ).toBeInTheDocument()
    expect(onDownloadError).toHaveBeenCalledWith(failure)
    expect(saveBlob).not.toHaveBeenCalled()
  })

  it('passes the scale on, and leaves out what the host excludes as well as its own', async () => {
    render(
      <DownloadButton
        target={(b) => b.parentElement}
        name="x"
        scale={3}
        exclude={(el) => el.id === 'ad'}
        background="transparent"
      />,
    )
    const self = button()
    await userEvent.click(self)
    await waitFor(() => expect(elementToPng).toHaveBeenCalled())
    const [, options] = vi.mocked(elementToPng).mock.calls[0]
    expect(options?.scale).toBe(3)
    expect(options?.background).toBe('transparent')
    const ad = document.createElement('div')
    ad.id = 'ad'
    expect(options?.skip?.(ad)).toBe(true)
    expect(options?.skip?.(self)).toBe(true)
    expect(options?.skip?.(document.createElement('div'))).toBe(false)
  })

  it('waits while a picture is being made, so a second press makes no second file', async () => {
    let finish!: (blob: Blob) => void
    vi.mocked(elementToPng).mockReturnValue(new Promise((resolve) => (finish = resolve)))
    render(<DownloadButton target={(b) => b.parentElement} name="x" />)
    await userEvent.click(button())
    expect(button()).toBeDisabled()
    expect(button()).toHaveAttribute('aria-busy', 'true')
    finish(png)
    await screen.findByRole('button', { name: 'Downloaded' })
    expect(elementToPng).toHaveBeenCalledTimes(1)
  })

  it('goes back to its name after a moment, and can be pressed again while it still confirms', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      render(<DownloadButton target={(b) => b.parentElement} name="x" />)
      await user.click(button())
      await user.click(await screen.findByRole('button', { name: 'Downloaded' }))
      await waitFor(() => expect(saveBlob).toHaveBeenCalledTimes(2))
      // The second press restarted the wait; it is still confirming until that is over.
      expect(screen.getByRole('button', { name: 'Downloaded' })).toBeInTheDocument()
      await act(async () => void vi.advanceTimersByTime(2100))
      expect(button()).toBeEnabled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('lets go of its timer if it leaves while it is confirming', async () => {
    const clear = vi.spyOn(globalThis, 'clearTimeout')
    const { unmount } = render(<DownloadButton target={(b) => b.parentElement} name="x" />)
    await userEvent.click(button())
    await screen.findByRole('button', { name: 'Downloaded' })
    clear.mockClear()
    unmount()
    expect(clear).toHaveBeenCalled()
    clear.mockRestore()
  })

  it('takes the host’s words and stays off when told to', () => {
    render(
      <DownloadButton target={(b) => b.parentElement} name="x" label="Save the picture" disabled />,
    )
    expect(screen.getByRole('button', { name: 'Save the picture' })).toBeDisabled()
  })
})
