import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { InlineTip } from './inline-tip'

describe('InlineTip', () => {
  it('is a note with the tip in it, and nothing to dismiss by default', () => {
    render(<InlineTip>Citations open the source.</InlineTip>)
    expect(screen.getByRole('note')).toHaveTextContent('Citations open the source.')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows an icon when given one', () => {
    render(<InlineTip icon={<svg data-testid="bulb" />}>Tip</InlineTip>)
    expect(screen.getByTestId('bulb')).toBeInTheDocument()
  })

  it('can be dismissed, with a name that can change', async () => {
    const onDismiss = vi.fn()
    const { rerender } = render(<InlineTip onDismiss={onDismiss}>Tip</InlineTip>)
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss tip' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
    rerender(
      <InlineTip onDismiss={onDismiss} dismissLabel="Got it">
        Tip
      </InlineTip>,
    )
    expect(screen.getByRole('button', { name: 'Got it' })).toBeInTheDocument()
  })
})
