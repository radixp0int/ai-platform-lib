import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LiveRunStrip } from './live-run-strip'
import type { LiveRunStripProps } from './types'

const BASE: LiveRunStripProps = {
  subject: 'Harbor Street Supply Co.',
  line: 'Checking the filing',
  segments: ['done', 'current', 'upcoming'],
  stageLabel: 'Stage 2 of 3',
  detailsHref: '/runs/1',
  liveHref: '/runs/1/live',
}

describe('LiveRunStrip', () => {
  it('is a region named for the live run, with its subject and where it stands', () => {
    render(<LiveRunStrip {...BASE} />)
    expect(screen.getByRole('region', { name: 'Live run' })).toBeInTheDocument()
    expect(screen.getByText('Live run · Harbor Street Supply Co.')).toBeInTheDocument()
    expect(screen.getByText('Checking the filing')).toBeInTheDocument()
  })

  it('links to the run’s details and to the live run', () => {
    render(<LiveRunStrip {...BASE} />)
    expect(screen.getByRole('link', { name: 'Run details' })).toHaveAttribute('href', '/runs/1')
    expect(screen.getByRole('link', { name: 'Open live run' })).toHaveAttribute(
      'href',
      '/runs/1/live',
    )
  })

  it('offers no Review while the run is not waiting on the reader', () => {
    render(<LiveRunStrip {...BASE} reviewHref="/runs/1/review" />)
    expect(screen.queryByRole('link', { name: 'Review' })).toBeNull()
  })

  it('offers Review when the run needs the reader and says where it goes', () => {
    render(<LiveRunStrip {...BASE} needsYou reviewHref="/runs/1/review" />)
    expect(screen.getByRole('link', { name: 'Review' })).toHaveAttribute('href', '/runs/1/review')
  })

  it('offers no Review when it needs the reader but has nowhere to send them', () => {
    render(<LiveRunStrip {...BASE} needsYou />)
    expect(screen.queryByRole('link', { name: 'Review' })).toBeNull()
  })
})
