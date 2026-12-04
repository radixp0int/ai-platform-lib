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
    expect(region).toHaveClass('ui-toaster--icon-start')
    expect(region).toHaveAttribute('data-y-position', 'top')
  })

  it('accepts a centered icon alignment', async () => {
    const { container } = render(<Toaster iconAlign="center" />)
    act(() => {
      toast('Hello')
    })
    await screen.findByText('Hello')
    expect(container.querySelector('[data-sonner-toaster]')).toHaveClass('ui-toaster--icon-center')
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

  it('renders a persistent toast with a title, description, and close button', async () => {
    render(<Toaster duration={4000} visibleToasts={5} gap={12} />)
    act(() => {
      toast.error('Upload failed', {
        description: 'Check your connection.',
        duration: Infinity,
        closeButton: true,
      })
    })
    expect(await screen.findByText('Upload failed')).toBeInTheDocument()
    expect(screen.getByText('Check your connection.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close toast' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close toast' }))
    expect(screen.getByText('Upload failed').closest('[data-sonner-toast]')).toHaveAttribute(
      'data-removed',
      'true',
    )
  })
})
