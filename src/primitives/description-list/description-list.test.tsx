import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DescriptionList } from './description-list'

const ROWS = [
  ['Owner', 'Platform team'],
  ['Region', <b key="r">us-east</b>],
] as const

describe('DescriptionList', () => {
  it('pairs each term with its detail', () => {
    render(<DescriptionList rows={ROWS} />)
    expect(screen.getAllByRole('term').map((t) => t.textContent)).toEqual(['Owner', 'Region'])
    expect(screen.getAllByRole('definition').map((d) => d.textContent)).toEqual([
      'Platform team',
      'us-east',
    ])
  })

  it('lets each row’s parts be styled by the caller', () => {
    render(
      <DescriptionList
        rows={ROWS}
        className="list"
        rowClassName="row"
        termClassName="term"
        detailClassName="detail"
      />,
    )
    expect(screen.getByText('Owner')).toHaveClass('term')
    expect(screen.getByText('Platform team')).toHaveClass('detail')
    expect(screen.getByText('Owner').parentElement).toHaveClass('row')
    expect(screen.getByText('Owner').closest('dl')).toHaveClass('list')
  })

  it('lays the rows out with the grid’s own cells unless told otherwise', () => {
    render(<DescriptionList rows={ROWS} />)
    expect(screen.getByText('Owner').parentElement).toHaveClass('contents')
  })
})
