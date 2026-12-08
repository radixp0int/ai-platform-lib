import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { UiSizeProvider } from '../../lib/uiSize'
import { SourceFigure } from './source-figure'

const SOURCE = 'graph TD\nA-->B'
const drawing = <p>the drawing</p>

describe('SourceFigure', () => {
  it('holds a placeholder with no controls while pending', () => {
    render(
      <SourceFigure label="Flowchart" source={SOURCE} status="pending" backdrop={<i>so far</i>} />,
    )
    expect(screen.getByRole('figure')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('figure')).toHaveTextContent('Flowchart')
    expect(screen.getByText('Drawing…')).toBeInTheDocument()
    expect(screen.getByText('so far')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('shows the note, then the source, when it failed', () => {
    render(<SourceFigure label="Flowchart" source={SOURCE} status="failed" note="Can’t draw it." />)
    expect(screen.getByText('Can’t draw it.')).toBeInTheDocument()
    expect(screen.getByText(/graph TD/).closest('pre')).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Copy source' })).toBeInTheDocument()
  })

  it('shows the drawing, then the source, then the drawing again', async () => {
    render(
      <SourceFigure label="Flowchart" source={SOURCE} status="drawn">
        {drawing}
      </SourceFigure>,
    )
    expect(screen.getByRole('figure')).not.toHaveAttribute('aria-busy')
    expect(screen.getByText('the drawing')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show source' }))
    expect(screen.queryByText('the drawing')).toBeNull()
    expect(screen.getByText(/graph TD/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show figure' })).toHaveTextContent('Figure')
    await userEvent.click(screen.getByRole('button', { name: 'Show figure' }))
    expect(screen.getByText('the drawing')).toBeInTheDocument()
  })

  it('offers each view beside the source, one at a time', async () => {
    render(
      <SourceFigure
        label="Heatmap"
        source={SOURCE}
        status="drawn"
        views={[{ id: 'table', label: 'Table', showLabel: 'Show table', render: () => 'cells' }]}
        labels={{ drawn: 'Chart', showDrawn: 'Show chart' }}
      >
        {drawing}
      </SourceFigure>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Show table' }))
    expect(screen.getByText('cells')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show chart' })).toHaveTextContent('Chart')
    // Straight from one view to another, without going back to the drawing.
    await userEvent.click(screen.getByRole('button', { name: 'Show source' }))
    expect(screen.queryByText('cells')).toBeNull()
    expect(screen.getByText(/graph TD/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show table' })).toHaveTextContent('Table')
  })

  it('writes the source smaller in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <SourceFigure label="Flowchart" source={SOURCE} status="failed" />
      </UiSizeProvider>,
    )
    expect(screen.getByText(/graph TD/).closest('pre')!.className).toContain('text-xs')
  })
})
