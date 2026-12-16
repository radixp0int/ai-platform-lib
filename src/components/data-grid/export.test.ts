import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadFile, downloadRows, toCsv, toJson, type ExportColumn } from './export'

type Row = { name: string; seats: number; note?: string | null }

const columns: ExportColumn<Row>[] = [
  { key: 'name', header: 'Name' },
  { key: 'seats', header: 'Seats' },
  { key: 'note', header: 'Note' },
]

describe('toCsv', () => {
  it('writes a header line, then one line per row', () => {
    expect(toCsv([{ name: 'Crestview Builders', seats: 412 }], columns)).toBe(
      'Name,Seats,Note\r\nCrestview Builders,412,',
    )
  })

  it('quotes cells with commas, quotes or line breaks', () => {
    const csv = toCsv([{ name: 'Liberty, Print', seats: 1, note: 'say "hi"\nthen go' }], columns)
    expect(csv.split('\r\n')[1]).toBe('"Liberty, Print",1,"say ""hi""\nthen go"')
  })

  it('keeps text that looks like a formula from running, but leaves numbers alone', () => {
    const csv = toCsv([{ name: '=HYPERLINK("x")', seats: -5, note: '@sum' }], columns)
    expect(csv.split('\r\n')[1]).toBe(`"'=HYPERLINK(""x"")",-5,'@sum`)
  })

  it('reads a derived value when a column gives one', () => {
    const csv = toCsv(
      [{ name: 'A', seats: 3 }],
      [{ key: 'label', header: 'Label', value: (r) => `${r.name} (${r.seats})` }],
    )
    expect(csv).toBe('Label\r\nA (3)')
  })
})

describe('toJson', () => {
  it('keys each row by the columns, with null for nothing', () => {
    expect(JSON.parse(toJson([{ name: 'A', seats: 3 }], columns))).toEqual([
      { name: 'A', seats: 3, note: null },
    ])
  })

  it('writes the rows as they are without columns', () => {
    expect(JSON.parse(toJson([{ name: 'A', seats: 3 }]))).toEqual([{ name: 'A', seats: 3 }])
  })
})

describe('downloadFile and downloadRows', () => {
  /** jsdom has no object URLs: record what is made and which link is clicked. */
  function spy() {
    const blobs: Blob[] = []
    URL.createObjectURL = vi.fn((blob: Blob) => (blobs.push(blob), 'blob:test'))
    URL.revokeObjectURL = vi.fn()
    const clicked: { name: string; href: string }[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push({ name: this.download, href: this.href })
    })
    return { blobs, clicked }
  }

  afterEach(() => vi.restoreAllMocks())

  it('saves text under a name, then cleans up its link and URL', async () => {
    const { blobs, clicked } = spy()
    downloadFile('notes.txt', 'hello')
    expect(clicked).toEqual([{ name: 'notes.txt', href: 'blob:test' }])
    expect(await blobs[0]!.text()).toBe('hello')
    expect(document.querySelector('a[download]')).toBeNull()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test')
  })

  it('puts a byte-order mark on a CSV so Excel reads it as UTF-8', async () => {
    const { blobs } = spy()
    downloadFile('a.csv', 'Name', 'text/csv;charset=utf-8')
    expect([...new Uint8Array(await blobs[0]!.arrayBuffer()).slice(0, 3)]).toEqual([
      0xef, 0xbb, 0xbf,
    ])
  })

  it('writes CSV for csv and JSON for any other format', async () => {
    const { blobs, clicked } = spy()
    downloadRows('tenants', 'csv', [{ name: 'A', seats: 3 }], columns)
    downloadRows('tenants', 'json', [{ name: 'A', seats: 3 }], columns)
    expect(clicked.map((c) => c.name)).toEqual(['tenants.csv', 'tenants.json'])
    expect(await blobs[0]!.text()).toContain('Name,Seats,Note')
    expect(JSON.parse(await blobs[1]!.text())).toEqual([{ name: 'A', seats: 3, note: null }])
  })
})
