import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { toast, Toaster } from './index'

afterEach(() => toast.dismiss())

describe('Toaster', () => {
  it('renders the selected density and passes through Sonner options', async () => {
    const { container } = render(<Toaster density="compact" position="top-center" />)
    act(() => {
      toast('Hello')
    })
    await screen.findByText('Hello')
    const region = container.querySelector('[data-sonner-toaster]')
    expect(region).toHaveClass('ui-toaster--compact')
    expect(region).toHaveAttribute('data-y-position', 'top')
  })

  it('tracks a callback from loading to success', async () => {
    render(<Toaster />)
    let resolve!: (value: string) => void
    const operation = vi.fn(
      () =>
        new Promise<string>((done) => {
          resolve = done
        }),
    )
    act(() => {
      toast.promise(operation, {
        loading: 'Uploading',
        success: (name) => `${name} uploaded`,
        error: 'Failed',
      })
    })
    expect(await screen.findByText('Uploading')).toBeInTheDocument()
    expect(operation).toHaveBeenCalledOnce()
    await act(async () => resolve('Document'))
    expect(await screen.findByText('Document uploaded')).toBeInTheDocument()
  })

  it('shows a failure when the operation rejects', async () => {
    render(<Toaster />)
    let reject!: (reason: Error) => void
    act(() => {
      toast.promise(
        () =>
          new Promise((_, fail) => {
            reject = fail
          }),
        { loading: 'Saving', success: 'Saved', error: 'Save failed' },
      )
    })
    expect(await screen.findByText('Saving')).toBeInTheDocument()
    await act(async () => reject(new Error('Network error')))
    expect(await screen.findByText('Save failed')).toBeInTheDocument()
  })

  it('shows multiple notifications and invokes an action inside one', async () => {
    render(<Toaster />)
    const undo = vi.fn()
    act(() => {
      toast('Document saved')
      toast('Chat deleted', { action: { label: 'Undo', onClick: undo } })
    })
    expect(await screen.findByText('Document saved')).toBeInTheDocument()
    expect(await screen.findByText('Chat deleted')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(undo).toHaveBeenCalledOnce()
  })
})
