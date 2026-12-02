import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { InfoLabel } from './info-label'

describe('InfoLabel', () => {
  it('shows the label with a button that says what it means', () => {
    render(<InfoLabel label="P95 latency" info="Slowest 5% of answers" />)
    expect(screen.getByText('P95 latency')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'About p95 latency: Slowest 5% of answers' }),
    ).toBeInTheDocument()
  })
})
