import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GridCard } from './grid-card'

describe('GridCard', () => {
  it.each([false, '', undefined])('is named by label when the title is %j', (title) => {
    render(
      <GridCard title={title} label="Tenants">
        rows
      </GridCard>,
    )
    expect(screen.getByRole('region', { name: 'Tenants' })).toBeInTheDocument()
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })
})
