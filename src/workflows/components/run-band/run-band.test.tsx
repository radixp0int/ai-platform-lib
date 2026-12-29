import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RunBand } from './run-band'
import { RunBandButton } from './run-band-button'

describe('RunBand', () => {
  it('keeps retry, view switching and attention counters available with run context', async () => {
    const onRetry = vi.fn()
    const onViewChange = vi.fn()
    const onFailures = vi.fn()
    render(
      <RunBand
        crumbs={[
          { label: 'Workflows', href: '/workflows' },
          { label: 'Contract review', href: '/workflows/contract' },
        ]}
        title="Contract #42"
        status={{ tone: 'failed', label: 'Upload failed' }}
        facts="Started by Dana · v12"
        view="canvas"
        views={[
          { value: 'canvas', label: 'Canvas' },
          { value: 'details', label: 'Details' },
        ]}
        onViewChange={onViewChange}
        actions={<RunBandButton onClick={onRetry}>Retry step</RunBandButton>}
        progress={{
          label: 'Stage 2 of 3',
          segments: ['done', 'current', 'upcoming'],
          current: 'failed',
          caption: 'Upload needs retry',
        }}
        counters={[{ tone: 'failed', label: '1 failed step', onClick: onFailures }]}
      />,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Contract #42' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Workflows' })).toHaveAttribute('href', '/workflows')
    expect(screen.getByRole('link', { name: 'Contract review' })).toHaveAttribute(
      'href',
      '/workflows/contract',
    )
    expect(screen.getByText('Upload failed')).toBeInTheDocument()
    expect(screen.getByText('Started by Dana · v12')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Stage 2 of 3' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry step' }))
    await userEvent.click(screen.getByRole('button', { name: 'Details' }))
    await userEvent.click(screen.getByRole('button', { name: '1 failed step' }))
    expect(onRetry).toHaveBeenCalledOnce()
    expect(onViewChange).toHaveBeenCalledWith('details')
    expect(onFailures).toHaveBeenCalledOnce()
  })

  it('supports a minimal run header and a disabled icon action without submitting a form', async () => {
    const onClick = vi.fn()
    render(
      <RunBand
        crumbs={[]}
        title="New run"
        view="details"
        views={[{ value: 'details', label: 'Details' }]}
        onViewChange={vi.fn()}
        actions={
          <RunBandButton iconOnly disabled aria-label="Retry step" onClick={onClick}>
            ↻
          </RunBandButton>
        }
      />,
    )
    const retry = screen.getByRole('button', { name: 'Retry step' })
    expect(retry).toHaveAttribute('type', 'button')
    expect(retry).toBeDisabled()
    await userEvent.click(retry)
    expect(onClick).not.toHaveBeenCalled()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})

it('is not a second banner under the top bar', () => {
  render(
    <RunBand
      crumbs={[]}
      title="New run"
      view="details"
      views={[{ value: 'details', label: 'Details' }]}
      onViewChange={vi.fn()}
    />,
  )
  expect(screen.queryByRole('banner')).not.toBeInTheDocument()
})
