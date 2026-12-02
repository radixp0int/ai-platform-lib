import { describe, expect, it } from 'vitest'
import {
  djangoPageAdapter,
  formatSort,
  parseSort,
  plainPageAdapter,
  springPageAdapter,
  staticPage,
} from './adapters'

describe('parseSort', () => {
  it('reads nothing as no sort', () => {
    expect(parseSort(undefined)).toEqual([])
    expect(parseSort(null)).toEqual([])
    expect(parseSort('')).toEqual([])
    expect(parseSort(7)).toEqual([])
    expect(parseSort(true)).toEqual([])
  })

  it('reads the query-string form, one clause or several', () => {
    expect(parseSort('name,asc')).toEqual([{ field: 'name', direction: 'asc' }])
    expect(parseSort(' name ,DESC ; created,desc;;')).toEqual([
      { field: 'name', direction: 'desc' },
      { field: 'created', direction: 'desc' },
    ])
  })

  it('defaults a clause with no direction, or an odd one, to ascending', () => {
    expect(parseSort('name')).toEqual([{ field: 'name', direction: 'asc' }])
    expect(parseSort('name,sideways')).toEqual([{ field: 'name', direction: 'asc' }])
  })

  it('drops a clause with no field', () => {
    expect(parseSort(',desc')).toEqual([])
  })

  it('reads objects under any of the usual keys', () => {
    expect(parseSort({ field: 'a', direction: 'desc' })).toEqual([
      { field: 'a', direction: 'desc' },
    ])
    expect(parseSort({ property: 'b', order: 'DESC' })).toEqual([{ field: 'b', direction: 'desc' }])
    expect(parseSort({ key: 'c', dir: 'asc' })).toEqual([{ field: 'c', direction: 'asc' }])
    expect(parseSort({ name: 'd' })).toEqual([{ field: 'd', direction: 'asc' }])
  })

  it('reads an object with no usable field as no sort', () => {
    expect(parseSort({ direction: 'asc' })).toEqual([])
    expect(parseSort({ field: 4 })).toEqual([])
    expect(parseSort({ field: '' })).toEqual([])
  })

  it('flattens an array of any of these', () => {
    expect(parseSort(['a,desc', { property: 'b' }, [{ field: 'c' }], null])).toEqual([
      { field: 'a', direction: 'desc' },
      { field: 'b', direction: 'asc' },
      { field: 'c', direction: 'asc' },
    ])
  })
})

describe('formatSort', () => {
  it('writes the query-string form back, and round-trips', () => {
    const sort = [
      { field: 'name', direction: 'asc' as const },
      { field: 'created', direction: 'desc' as const },
    ]
    expect(formatSort(sort)).toBe('name,asc;created,desc')
    expect(parseSort(formatSort(sort))).toEqual(sort)
    expect(formatSort([])).toBe('')
  })
})

describe('djangoPageAdapter', () => {
  const envelope = {
    success: true,
    data: {
      content: [{ id: 1 }, { id: 2 }],
      first: false,
      last: true,
      page: { elements: 2, number: 2, offset: 21, size: 10 },
      total: { elements: 22, pages: 3 },
      sort: 'id,desc',
    },
  }

  it('turns the 0-based page number into a 1-based one and keeps the rest', () => {
    expect(djangoPageAdapter(envelope)).toEqual({
      content: [{ id: 1 }, { id: 2 }],
      page: 3,
      size: 10,
      elements: 2,
      offset: 21,
      totalElements: 22,
      totalPages: 3,
      sort: [{ field: 'id', direction: 'desc' }],
      first: false,
      last: true,
    })
  })

  it('accepts the bare data object', () => {
    expect(djangoPageAdapter(envelope.data).page).toBe(3)
  })

  it('works out first and last when the server does not say', () => {
    const page = djangoPageAdapter({
      data: { content: [1], page: { number: 0, size: 1 }, total: { elements: 5, pages: 5 } },
    })
    expect(page.first).toBe(true)
    expect(page.last).toBe(false)
  })

  it('copes with nothing at all', () => {
    expect(djangoPageAdapter(undefined)).toEqual({
      content: [],
      page: 1,
      size: 0,
      elements: 0,
      offset: 1,
      totalElements: 0,
      totalPages: 1,
      sort: [],
      first: true,
      last: true,
    })
  })

  it('takes the size from the rows when the envelope has none', () => {
    expect(djangoPageAdapter({ content: [1, 2, 3] }).size).toBe(3)
  })
})

describe('springPageAdapter', () => {
  it('computes the offset and reads Spring’s own names', () => {
    expect(
      springPageAdapter({
        content: ['a', 'b'],
        number: 1,
        size: 2,
        numberOfElements: 2,
        totalElements: 5,
        totalPages: 3,
        sort: [{ property: 'name', direction: 'DESC' }],
        first: false,
        last: false,
      }),
    ).toEqual({
      content: ['a', 'b'],
      page: 2,
      size: 2,
      elements: 2,
      offset: 3,
      totalElements: 5,
      totalPages: 3,
      sort: [{ field: 'name', direction: 'desc' }],
      first: false,
      last: false,
    })
  })

  it('derives first and last, and survives an empty envelope', () => {
    const page = springPageAdapter({ content: [1], number: 0, size: 1, totalPages: 1 })
    expect(page.first).toBe(true)
    expect(page.last).toBe(true)
    expect(springPageAdapter(null)).toMatchObject({ content: [], page: 1, size: 0, offset: 1 })
  })

  it('takes the size from the rows when Spring sends none', () => {
    expect(springPageAdapter({ content: [1, 2] }).size).toBe(2)
  })
})

describe('plainPageAdapter', () => {
  it('finds the rows under any of the usual keys', () => {
    for (const key of ['items', 'results', 'data', 'content']) {
      expect(plainPageAdapter({ [key]: [1, 2] }).content).toEqual([1, 2])
    }
    expect(plainPageAdapter({ items: 'no' }).content).toEqual([])
  })

  it('reads the page, size and total under their usual names', () => {
    expect(
      plainPageAdapter({ items: ['a'], page: 2, limit: 10, count: 25, sort: 'a,desc' }),
    ).toEqual({
      content: ['a'],
      page: 2,
      size: 10,
      elements: 1,
      offset: 11,
      totalElements: 25,
      totalPages: 3,
      sort: [{ field: 'a', direction: 'desc' }],
      first: false,
      last: false,
    })
    expect(plainPageAdapter({ items: [], perPage: 5, total: 5 }).size).toBe(5)
    expect(
      plainPageAdapter({ items: [], size: 4, total: 8, offset: 9, totalPages: 7 }),
    ).toMatchObject({ offset: 9, totalPages: 7 })
  })

  it('counts a missing or zero page as the first', () => {
    expect(plainPageAdapter({ items: [1], page: 0 }).page).toBe(1)
    expect(plainPageAdapter({}).totalPages).toBe(1)
  })

  it('has one page when the size is unknown', () => {
    expect(plainPageAdapter({ total: 40 }).totalPages).toBe(1)
  })
})

describe('staticPage', () => {
  it('is one page holding every row', () => {
    expect(staticPage(['a', 'b'])).toEqual({
      content: ['a', 'b'],
      page: 1,
      size: 2,
      elements: 2,
      offset: 1,
      first: true,
      last: true,
      totalElements: 2,
      totalPages: 1,
      sort: [],
    })
  })

  it('has no offset when empty, and carries the sort it is given', () => {
    const sort = [{ field: 'a', direction: 'asc' as const }]
    expect(staticPage([], sort)).toMatchObject({ offset: 0, size: 0, sort })
  })
})
