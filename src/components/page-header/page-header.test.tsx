import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PageHeader } from './page-header'

describe('PageHeader', () => {
  it('exposes the page heading, description and page actions', () => {
    const { rerender } = render(
      <PageHeader
        title="Evaluations"
        description="Generate and review test cases."
        aria-label="Evaluation actions"
      >
        <button>Create test</button>
      </PageHeader>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Evaluations' })).toBeInTheDocument()
    expect(screen.getByText('Generate and review test cases.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create test' })).toBeInTheDocument()
    expect(screen.getByRole('banner', { name: 'Evaluation actions' })).toBeInTheDocument()
    rerender(<PageHeader title="Evaluations" />)
    expect(screen.queryByText('Generate and review test cases.')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
