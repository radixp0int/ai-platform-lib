import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BarList } from './bar-list'
import type { BarRow } from './types'

/** The drawn width of each row's bar, by the row's name. */
const widths = (rows: BarRow[]) => {
  render(<BarList label="Errors" rows={rows} />)
  return Object.fromEntries(
    screen
      .getAllByRole('listitem')
      .map((li) => [
        li.querySelector('.truncate')!.textContent,
        li.querySelector<HTMLElement>('[aria-hidden="true"]')!.style.width,
      ]),
  )
}

describe('BarList bars', () => {
  it('draws each bar as its share of the largest', () => {
    expect(
      widths([
        { name: 'A', value: 10 },
        { name: 'B', value: 5 },
        { name: 'Others', value: 40, rest: true },
      ]),
    ).toEqual({ A: '100%', B: '50%', Others: '100%' })
  })

  it('draws no bar for a value that is not a number, and leaves the rest to scale', () => {
    expect(
      widths([
        { name: 'A', value: 10 },
        { name: 'B', value: NaN },
        { name: 'C', value: Infinity },
        { name: 'D', value: 5 },
      ]),
    ).toEqual({ A: '100%', B: '0%', C: '0%', D: '50%' })
  })

  it('draws no bar for a value below zero', () => {
    expect(
      widths([
        { name: 'A', value: 10 },
        { name: 'B', value: -5 },
      ]),
    ).toEqual({ A: '100%', B: '0%' })
  })
})
