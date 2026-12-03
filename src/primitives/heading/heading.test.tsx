import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Heading } from './heading'

describe('Heading', () => {
  it('sets semantic level independently from the visual size', () => {
    const { rerender } = render(
      <Heading level={2} size="page">
        Overview
      </Heading>,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Overview' })).toHaveClass(
      'text-page-heading',
    )
    rerender(
      <Heading level={3} size="section">
        Details
      </Heading>,
    )
    expect(screen.getByRole('heading', { level: 3, name: 'Details' })).toHaveClass(
      'text-section-heading',
    )
    rerender(
      <Heading level={4} size="2xs">
        Small label
      </Heading>,
    )
    expect(screen.getByRole('heading', { level: 4, name: 'Small label' })).toHaveClass('text-2xs')
    rerender(
      <Heading level={2} size="xl">
        Large section
      </Heading>,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Large section' })).toHaveClass('text-xl')
  })
})
