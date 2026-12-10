import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { StepPreview } from './step-preview'

describe('StepPreview', () => {
  it('is a region with the step’s title, and no stage or summary when it has none', () => {
    const { container } = render(
      <StepPreview title="Check filing" onOpen={vi.fn()} onClose={vi.fn()} />,
    )
    expect(screen.getByRole('region', { name: 'Step preview' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Check filing' })).toBeInTheDocument()
    expect(container.querySelector('p')).toBeNull()
    expect(container.querySelector('.uppercase')).toBeNull()
  })

  it('shows its stage over the title, and a summary under it', () => {
    render(
      <StepPreview
        title="Check filing"
        stage="Intake"
        summary="Reads the filing and flags gaps."
        onOpen={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    expect(screen.getByText('Intake')).toBeInTheDocument()
    expect(screen.getByText('Reads the filing and flags gaps.')).toBeInTheDocument()
  })

  it('sets the title in mono only when told to, and takes a class', () => {
    const { rerender } = render(
      <StepPreview title="check_filing" onOpen={vi.fn()} onClose={vi.fn()} className="absolute" />,
    )
    expect(screen.getByRole('heading')).not.toHaveClass('font-mono')
    expect(screen.getByRole('region')).toHaveClass('absolute')
    rerender(<StepPreview title="check_filing" mono onOpen={vi.fn()} onClose={vi.fn()} />)
    expect(screen.getByRole('heading')).toHaveClass('font-mono')
  })

  it('opens the step, in its own words when it has them, and closes', async () => {
    const onOpen = vi.fn()
    const onClose = vi.fn()
    const { rerender } = render(<StepPreview title="T" onOpen={onOpen} onClose={onClose} />)
    await userEvent.click(screen.getByRole('button', { name: 'Open in details' }))
    expect(onOpen).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    rerender(<StepPreview title="T" openLabel="See the trace" onOpen={onOpen} onClose={onClose} />)
    expect(screen.getByRole('button', { name: 'See the trace' })).toBeInTheDocument()
  })
})
