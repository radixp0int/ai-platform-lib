import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ReviewSection, ReviewSections } from './review-section'

describe('ReviewSection', () => {
  it('lists label and value pairs and names its Edit button after the section', async () => {
    const onEdit = vi.fn()
    render(
      <ReviewSections>
        <ReviewSection
          title="Connection"
          editLabel="Edit connection"
          onEdit={onEdit}
          rows={[
            ['Name', 'Ledger'],
            ['Region', 'eu-west'],
          ]}
        />
      </ReviewSections>,
    )

    expect(screen.getByRole('heading', { name: 'Connection' })).toBeInTheDocument()
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(['Name', 'Region'])
    expect(screen.getAllByRole('definition').map((value) => value.textContent)).toEqual([
      'Ledger',
      'eu-west',
    ])

    await userEvent.click(screen.getByRole('button', { name: 'Edit connection' }))
    expect(onEdit).toHaveBeenCalledTimes(1)
  })

  it('shows its own children instead of rows when given them', () => {
    render(
      <ReviewSection title="Templates" editLabel="Edit templates" onEdit={vi.fn()}>
        <ul>
          <li>Starter</li>
        </ul>
      </ReviewSection>,
    )

    expect(screen.getByRole('listitem')).toHaveTextContent('Starter')
    expect(screen.queryByRole('term')).toBeNull()
  })
})

describe('ReviewSections', () => {
  it('frames its sections in one card and takes an extra class', () => {
    const { container } = render(
      <ReviewSections className="mt-4">
        <ReviewSection title="One" editLabel="Edit one" onEdit={vi.fn()} rows={[]} />
        <ReviewSection title="Two" editLabel="Edit two" onEdit={vi.fn()} rows={[]} />
      </ReviewSections>,
    )

    const frame = container.firstElementChild
    expect(frame).toHaveClass('divide-y', 'border', 'mt-4')
    expect(frame?.querySelectorAll('section')).toHaveLength(2)
  })
})
