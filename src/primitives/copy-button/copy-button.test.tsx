import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CopyButton } from './copy-button'

// The hold is a timeout, so the clock is faked. `userEvent` waits on a real
// timeout after every step and would never return; `fireEvent` does not wait.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  })
})
afterEach(() => {
  vi.useRealTimers()
  Reflect.deleteProperty(navigator, 'clipboard')
})

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

describe('CopyButton', () => {
  it('is named “Copy” until it has copied', () => {
    render(<CopyButton text="hello" />)
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('puts the text on the clipboard, says so, and reports it', () => {
    const onCopied = vi.fn()
    render(<CopyButton text="hello" onCopied={onCopied} />)
    press('Copy')
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('hello')
    expect(onCopied).toHaveBeenCalledWith('hello')
    expect(screen.getByRole('button', { name: 'Copied' })).toHaveAttribute('title', 'Copied')
    expect(screen.getByRole('status')).toHaveTextContent('Copied')
  })

  it('goes back to “Copy” after the hold, 1.5 seconds unless told otherwise', () => {
    render(<CopyButton text="hello" />)
    press('Copy')
    wait(1499)
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()
    wait(1)
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
  })

  it('restarts the hold when copied again, and takes its own words and hold', () => {
    render(<CopyButton text="x" label="Copy code" copiedLabel="Code copied" holdMs={1000} />)
    press('Copy code')
    wait(800)
    press('Code copied')
    wait(800)
    expect(screen.getByRole('button', { name: 'Code copied' })).toBeInTheDocument()
    wait(200)
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeInTheDocument()
  })

  it('still confirms where there is no clipboard to write to', () => {
    Reflect.deleteProperty(navigator, 'clipboard')
    render(<CopyButton text="hello" />)
    press('Copy')
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()
  })

  it('stops its timer when it leaves the page', () => {
    const { unmount } = render(<CopyButton text="hello" />)
    press('Copy')
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('passes size and shape on, and other props to the button', () => {
    render(<CopyButton text="x" size="lg" shape="circle" iconSize={20} data-testid="copy" />)
    const button = screen.getByTestId('copy')
    expect(button).toHaveClass('size-11', 'rounded-full')
    expect(button.querySelector('svg')).toHaveAttribute('width', '20')
  })
})
