import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../lib/uiSize'
import { Notice } from './notice'

describe('Notice', () => {
  it('is an info status by default', () => {
    render(<Notice>Saved</Notice>)
    const notice = screen.getByRole('status')
    expect(notice).toHaveTextContent('Saved')
    expect(notice).toHaveAttribute('data-tone', 'info')
  })

  it.each([
    ['info', 'status', 'border-brand-fg/25'],
    ['success', 'status', 'bg-success-surface'],
    ['warning', 'status', 'bg-caution-surface'],
    ['error', 'alert', 'bg-danger/8'],
  ] as const)('draws the %s tone as a %s', (tone, role, cls) => {
    render(<Notice tone={tone}>Message</Notice>)
    const notice = screen.getByRole(role)
    expect(notice).toHaveClass(cls)
    expect(notice.querySelector('svg')).toBeInTheDocument()
  })

  it('takes another role', () => {
    render(
      <Notice tone="error" role="note">
        Heads up
      </Notice>,
    )
    expect(screen.getByRole('note')).toBeInTheDocument()
  })

  it('swaps the glyph for another, or takes it away', () => {
    const { rerender } = render(<Notice icon={<b data-testid="mine" />}>Hi</Notice>)
    expect(screen.getByTestId('mine')).toBeInTheDocument()
    rerender(<Notice icon={false}>Hi</Notice>)
    expect(screen.getByRole('status').querySelector('[aria-hidden="true"]')).toBeNull()
  })

  it('names the state in a tag, when it has one', () => {
    const { rerender } = render(<Notice label="3 sources">Found</Notice>)
    expect(screen.getByText('3 sources')).toBeInTheDocument()
    rerender(<Notice>Found</Notice>)
    expect(screen.queryByText('3 sources')).not.toBeInTheDocument()
  })

  it('has one inline action, with a name of its own if given', async () => {
    const onClick = vi.fn()
    render(
      <Notice action={{ label: 'Retry', onClick, ariaLabel: 'Retry the upload' }}>Failed</Notice>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Retry the upload' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('can be dismissed, with a name that can change', async () => {
    const onDismiss = vi.fn()
    const { rerender } = render(<Notice onDismiss={onDismiss}>Hi</Notice>)
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
    rerender(
      <Notice onDismiss={onDismiss} dismissLabel="Close notice">
        Hi
      </Notice>,
    )
    expect(screen.getByRole('button', { name: 'Close notice' })).toHaveAttribute(
      'title',
      'Close notice',
    )
  })

  it('has no buttons unless it is given something to do', () => {
    render(<Notice>Hi</Notice>)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('tightens in the compact size', () => {
    const { rerender } = render(<Notice>Hi</Notice>)
    expect(screen.getByRole('status')).toHaveClass('px-3.5')
    rerender(
      <UiSizeProvider value="compact">
        <Notice>Hi</Notice>
      </UiSizeProvider>,
    )
    expect(screen.getByRole('status')).toHaveClass('px-3')
    expect(screen.getByText('Hi')).toHaveClass('text-control')
    expect(screen.getByRole('status')).toHaveClass('[--font-control:var(--font-control-compact)]')
  })

  it('takes a class and attributes', () => {
    render(
      <Notice className="mine" data-testid="n">
        Hi
      </Notice>,
    )
    expect(screen.getByTestId('n')).toHaveClass('mine')
  })
})
