import type { Locator, Page } from '@playwright/test'
import { expect, test } from '../../../tests/story'

test.describe('DataTable', () => {
  test('it is a captioned table with a header per column', async ({ story, page }) => {
    await story.open('components-datatable--basic')
    const table = page.getByRole('table', { name: 'Tenants' })
    await expect(table.getByRole('columnheader')).toHaveCount(6)
    await expect(table.getByRole('row')).toHaveCount(7) // header and six tenants
  })

  test('a sortable header sorts, then reverses, and says which way', async ({ story, page }) => {
    await story.open('components-datatable--sorting')
    const header = page.getByRole('columnheader', { name: 'Name' })
    const firstCell = page.getByRole('row').nth(1).getByRole('cell').first()
    await header.getByRole('button').click()
    await expect(header).toHaveAttribute('aria-sort', /ascending|descending/)
    const direction = await header.getAttribute('aria-sort')
    const first = await firstCell.innerText()
    await header.getByRole('button').click()
    await expect(header).not.toHaveAttribute('aria-sort', direction!)
    await expect(firstCell).not.toHaveText(first)
  })

  test('with minBodyHeight="page", the pager stays put on a short last page', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--steady-pages')
    const pager = page.getByRole('navigation', { name: 'Pagination' })
    const rows = page.getByRole('table', { name: 'Tenants' }).locator('tbody tr[data-open]')
    await expect(rows).toHaveCount(10)
    const full = (await pager.boundingBox())!.y
    await pager.getByRole('button', { name: 'Page 2' }).click()
    await expect(rows).toHaveCount(4)
    // A pixel either way: rows are measured in whole pixels.
    await expect.poll(async () => Math.abs((await pager.boundingBox())!.y - full)).toBeLessThan(1.5)
  })

  test('the bulk bar counts what is selected and clears it', async ({ story, page }) => {
    const root = await story.open('components-datatable--selection')
    await expect(root.getByText('2 selected')).toBeVisible()
    await page.getByRole('checkbox', { name: 'Select tnt_8f42c19b' }).check()
    await expect(root.getByText('3 selected')).toBeVisible()
    await page.getByRole('button', { name: 'Clear' }).click()
    await expect(root.getByText(/selected/)).toHaveCount(0)
    await expect(page.getByRole('checkbox', { name: 'Select tnt_8f42c19b' })).not.toBeChecked()
  })

  test('select all takes every row on the page, and reports a part selection as mixed', async ({
    story,
    page,
  }) => {
    const root = await story.open('components-datatable--selection')
    const all = page.getByRole('checkbox', { name: 'Select all rows on this page' })
    await expect(all).toHaveAttribute('aria-checked', 'mixed')
    await all.click()
    await expect(root.getByText('6 selected')).toBeVisible()
  })

  test('a row expands to show its detail', async ({ story, page }) => {
    await story.open('components-datatable--expandable-rows')
    const toggle = page.getByRole('button', { name: 'Prosperity Labs', exact: true })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })

  test('an expandable table has no caret column, and the open row carries the state', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--expandable-rows')
    // Six data columns and the actions column, and nothing for a disclosure glyph.
    await expect(page.getByRole('table').getByRole('columnheader')).toHaveCount(7)
    const open = page
      .getByRole('row')
      .filter({ has: page.getByRole('button', { name: 'Crestview Builders', exact: true }) })
    await expect(open).toHaveAttribute('data-open', 'true')
    const closed = page
      .getByRole('row')
      .filter({ has: page.getByRole('button', { name: 'Prosperity Labs', exact: true }) })
    await expect(closed).toHaveAttribute('data-open', 'false')
    // The avatar is filled on the open row only.
    const fill = (row: typeof open) =>
      row.locator('[data-avatar]').evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(await fill(open)).not.toBe(await fill(closed))
  })

  test('row actions stay out of the way until the row is hovered, focused or open', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--expandable-rows')
    // The fade is on the group the buttons sit in, not on each button.
    const actions = (name: string) =>
      page.getByRole('button', { name: `Edit ${name}` }).locator('xpath=..')
    await expect(actions('Crestview Builders')).toHaveCSS('opacity', '1') // open
    await expect(actions('Prosperity Labs')).toHaveCSS('opacity', '0')
    await page.getByRole('button', { name: 'Prosperity Labs', exact: true }).hover()
    await expect(actions('Prosperity Labs')).toHaveCSS('opacity', '1')
    await page.mouse.move(0, 0)
    await page.getByRole('button', { name: 'Edit Horizon Logistics' }).focus()
    await expect(actions('Horizon Logistics')).toHaveCSS('opacity', '1')
  })

  test('the sorted column marks its direction in a dark arrow, with a grey one beside it', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--sorting')
    const header = page.getByRole('columnheader', { name: 'Name' })
    await header.getByRole('button').click()
    const arrows = header.locator('svg')
    await expect(arrows).toHaveCount(2)
    const colour = (i: number) => arrows.nth(i).evaluate((el) => getComputedStyle(el).color)
    // Ascending: the up arrow is the dark one. Polled like the swap below: the
    // colour still runs through a transition, cut to 0.01ms under reduced
    // motion, and a read in the same frame as the click gets the old one.
    await expect.poll(async () => (await colour(0)) !== (await colour(1))).toBe(true)
    const [upBefore, downBefore] = [await colour(0), await colour(1)]
    await header.getByRole('button').click()
    await expect(header).toHaveAttribute('aria-sort', 'descending')
    // Descending swaps which one is dark.
    await expect.poll(() => colour(0)).toBe(downBefore)
    await expect.poll(() => colour(1)).toBe(upBefore)
  })

  test('a status pill is outlined and small', async ({ story, page }) => {
    await story.open('components-datatable--basic')
    const pill = page.getByText('Active').first()
    await expect(pill).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    expect((await pill.boundingBox())!.height).toBeLessThanOrEqual(24)
  })

  test('the first load keeps the columns and swaps only the rows for placeholders', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--loading')
    const table = page.getByRole('table')
    await expect(table.getByRole('columnheader')).toHaveCount(6)
    await expect(table.getByRole('cell').first()).toBeEmpty()
    await expect(table).toHaveAttribute('aria-busy', 'true')
    await expect(page.locator('[data-loading-line]')).toHaveCount(0)
  })

  test.describe('a refresh', () => {
    const lines = (page: Page) => ({
      top: page.locator('[data-loading-line="top"]'),
      bottom: page.locator('[data-loading-line="bottom"]'),
    })

    test('keeps the rows, unblurred, with a line under the header and one under the last row', async ({
      story,
      page,
    }) => {
      await story.open('components-datatable--refreshing')
      const table = page.getByRole('table')
      await expect(table).toHaveAttribute('aria-busy', 'true')
      await expect(table.getByRole('row')).toHaveCount(7) // header and six tenants, not the lines
      await expect(table.getByText('Crestview Builders')).toBeVisible()
      const look = (locator: Locator) =>
        locator.evaluate((el) => {
          const s = getComputedStyle(el)
          return { filter: s.filter, opacity: s.opacity }
        })
      for (const part of [table, table.locator('tbody')]) {
        expect(await look(part)).toEqual({ filter: 'none', opacity: '1' })
      }

      const header = (await table.locator('thead tr').first().boundingBox())!
      const rows = await table.locator('tbody tr[data-open]').all()
      const last = (await rows.at(-1)!.boundingBox())!
      const frame = (await table.boundingBox())!
      const { top, bottom } = lines(page)
      const [topBox, bottomBox] = [(await top.boundingBox())!, (await bottom.boundingBox())!]
      // Two pixels each, ending where the header and the last row end, as wide as the table.
      expect(topBox.height).toBe(2)
      expect(Math.abs(topBox.y + topBox.height - (header.y + header.height))).toBeLessThanOrEqual(2)
      expect(Math.abs(bottomBox.y + bottomBox.height - (last.y + last.height))).toBeLessThanOrEqual(
        2,
      )
      for (const line of [topBox, bottomBox]) expect(line.width).toBeCloseTo(frame.width, 0)
    })

    test('the light crosses the line, and stands still with reduced motion', async ({
      story,
      page,
    }) => {
      await story.open('components-datatable--refreshing')
      const light = lines(page).top.locator('span')
      const read = () =>
        light.evaluate((el) => {
          const s = getComputedStyle(el)
          return { animation: s.animationName, width: el.getBoundingClientRect().width }
        })
      const line = (await lines(page).top.boundingBox())!

      // The tests run with reduced motion: no travel, the whole line lit.
      const still = await read()
      expect(still.animation).toBe('none')
      expect(still.width).toBeCloseTo(line.width, 0)

      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await expect.poll(async () => (await read()).animation).toBe('comet')
      // A short light, about the length of a third of the line.
      expect((await read()).width).toBeCloseTo(line.width * 0.36, 0)
    })

    test('is brighter in dark mode, and the rows are as readable', async ({ story, page }) => {
      const gradient = () =>
        lines(page)
          .top.locator('span')
          .evaluate((el) => getComputedStyle(el).backgroundImage)
      await story.open('components-datatable--refreshing', { mode: 'light' })
      const light = await gradient()
      await story.open('components-datatable--refreshing', { mode: 'dark' })
      expect(await gradient()).not.toBe(light)
      await expect(page.getByRole('table').getByText('Crestview Builders')).toBeVisible()
    })
  })

  test('empty says so inside the table', async ({ story, page }) => {
    await story.open('components-datatable--empty')
    await expect(page.getByRole('table').getByRole('row')).toHaveCount(2) // header and the message
  })

  test.describe('sorting by type', () => {
    const request = (page: Page) => page.getByRole('status', { name: 'Sort request' })
    /** The text of one column, top to bottom. */
    const column = (page: Page, n: number) =>
      page.locator(`#storybook-root tbody tr td:nth-child(${n})`).allInnerTexts()
    const names = (page: Page) =>
      page.locator('#storybook-root tbody tr [data-row-title]').allInnerTexts()

    test('a numeric column sorts as numbers, so 88 comes before 412', async ({ story, page }) => {
      await story.open('components-datatable--sorting')
      const header = page.getByRole('columnheader', { name: 'Seats in use' })
      await header.getByRole('button').click()
      const used = async () => (await column(page, 4)).map((cell) => Number(cell.split('/')[0]))
      // As text this would read 0, 12, 19, 287, 412, 412, 88, 903.
      expect(await used()).toEqual([0, 12, 19, 88, 287, 412, 412, 903])
      await expect(header).toHaveAttribute('aria-sort', 'ascending')
      await expect(request(page)).toHaveText('?sort=seats,asc')
      await header.getByRole('button').click()
      expect(await used()).toEqual([903, 412, 412, 287, 88, 19, 12, 0])
      await expect(request(page)).toHaveText('?sort=seats,desc')
    })

    test('a text column sorts without regard to case', async ({ story, page }) => {
      await story.open('components-datatable--sorting')
      await page.getByRole('columnheader', { name: 'Name' }).getByRole('button').click()
      const sorted = await names(page)
      // "apex Cooperative" starts with a lowercase letter and still comes first.
      expect(sorted[0]).toBe('apex Cooperative')
      expect(sorted).toEqual(
        [...sorted].sort((a, b) =>
          a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true }),
        ),
      )
      await expect(request(page)).toHaveText('?sort=name,asc')
    })

    test('a date column sorts by date, and a row with no date goes last either way', async ({
      story,
      page,
    }) => {
      await story.open('components-datatable--sorting')
      const header = page.getByRole('columnheader', { name: 'Created' })
      await header.getByRole('button').click()
      const dates = async () => column(page, 5)
      let shown = await dates()
      expect(shown.at(-1)).toBe('–')
      const time = (cell: string) => new Date(cell).getTime()
      expect(shown.slice(0, -1).map(time)).toEqual(
        [...shown.slice(0, -1).map(time)].sort((a, b) => a - b),
      )
      await header.getByRole('button').click()
      shown = await dates()
      expect(shown.at(-1), 'still last when descending').toBe('–')
      expect(shown.slice(0, -1).map(time)).toEqual(
        [...shown.slice(0, -1).map(time)].sort((a, b) => b - a),
      )
    })

    test('a column with sortable: false, or with no key, is not a button and never reaches the request', async ({
      story,
      page,
    }) => {
      await story.open('components-datatable--sorting')
      for (const name of ['Email', 'Status']) {
        const header = page.getByRole('columnheader', { name })
        await expect(header.getByRole('button')).toHaveCount(0)
        await expect(header).not.toHaveAttribute('aria-sort', /.+/)
      }
      await expect(request(page)).toHaveText('(no sort parameter)')
      await page.getByRole('columnheader', { name: 'Name' }).getByRole('button').click()
      await expect(request(page)).toHaveText('?sort=name,asc')
      await expect(request(page)).not.toContainText('email')
    })
  })

  test.describe('row tones', () => {
    /** A row's edge colour, read off its 3px inset shadow; null when it has none. */
    const edgeOf = (el: Element) => {
      const shadow = getComputedStyle(el).boxShadow
      const match = shadow.match(/([a-z]+\([^)]*\)) 3px 0px 0px 0px inset/)
      return match ? match[1] : null
    }

    test('each tone draws a 3px edge down the row, and no tone draws none', async ({
      story,
      page,
    }) => {
      await story.open('components-datatable--row-tones')
      const rows = page.getByRole('table', { name: 'Row tones' }).locator('tbody tr')
      await expect(rows).toHaveCount(5)
      for (const tone of ['error', 'warning', 'info', 'success']) {
        const edge = await page.locator(`tr[data-tone="${tone}"]`).evaluate(edgeOf)
        expect(edge, `${tone} has an edge`).not.toBeNull()
      }
      const plain = rows.filter({ hasText: 'no tone' })
      await expect(plain).not.toHaveAttribute('data-tone')
      expect(await plain.evaluate(edgeOf)).toBeNull()
      // Warning is the caution amber, error the danger red: four different colours.
      expect(await page.locator('tr[data-tone="warning"]').evaluate(edgeOf)).toBe('rgb(161, 98, 7)')
      const colours = await page
        .locator('tr[data-tone]')
        .evaluateAll((els) =>
          els.map((el) => getComputedStyle(el).boxShadow.match(/^(.*?) 3px 0px/)?.[1]),
        )
      expect(new Set(colours).size).toBe(4)
    })

    test('the edge takes no room: toned and plain cells line up', async ({ story, page }) => {
      await story.open('components-datatable--row-tones')
      const table = page.getByRole('table', { name: 'Row tones' })
      const firstCell = (sel: string) => table.locator(sel).locator('td').first().boundingBox()
      const toned = (await firstCell('tr[data-tone="error"]'))!
      const plain = (await firstCell('tbody tr:not([data-tone])'))!
      expect(toned.x).toBe(plain.x)
      expect(toned.width).toBe(plain.width)
    })

    test('the edge is on the row, not a cell, so it spans the full height', async ({
      story,
      page,
    }) => {
      await story.open('components-datatable--row-tones')
      const row = page.locator('tr[data-tone="error"]')
      expect(await row.evaluate(edgeOf)).not.toBeNull()
      const cells = await row
        .locator('td')
        .evaluateAll((tds) => tds.map((td) => getComputedStyle(td).boxShadow))
      expect(cells.every((s) => !/3px 0px 0px 0px inset/.test(s))).toBe(true)
      const rowBox = (await row.boundingBox())!
      const cellBox = (await row.locator('td').first().boundingBox())!
      expect(cellBox.height).toBe(rowBox.height)
    })

    test('a selected or hovered row keeps its edge', async ({ story, page }) => {
      await story.open('components-datatable--runs-list')
      const selected = page.locator('tr[data-selected="true"]')
      await expect(selected).toHaveAttribute('data-tone', 'warning')
      expect(await selected.evaluate(edgeOf)).toBe('rgb(161, 98, 7)')
      const failed = page.locator('tr[data-tone="error"]')
      const before = await failed.evaluate(edgeOf)
      await failed.hover()
      expect(await failed.evaluate(edgeOf)).toBe(before)
      // Selecting it keeps it too.
      await page.getByRole('checkbox', { name: /Northwind Supplies/ }).check()
      await expect(failed).toHaveAttribute('data-selected', 'true')
      expect(await failed.evaluate(edgeOf)).toBe(before)
    })

    test('the runs list: one failed, three waiting on someone, the rest plain', async ({
      story,
      page,
    }) => {
      await story.open('components-datatable--runs-list')
      await expect(page.locator('tr[data-tone="error"]')).toHaveCount(1)
      await expect(page.locator('tr[data-tone="warning"]')).toHaveCount(3)
      const table = page.getByRole('table', { name: 'Runs' })
      await expect(table.locator('tbody tr:not([data-tone])')).toHaveCount(3)
    })

    test('in dark, the edges take the dark tone values', async ({ story, page }) => {
      await story.open('components-datatable--runs-list-dark')
      const warning = await page.locator('tr[data-tone="warning"]').first().evaluate(edgeOf)
      expect(warning).not.toBeNull()
      expect(warning).not.toBe('rgb(161, 98, 7)')
      expect(await page.locator('tr[data-tone="error"]').evaluate(edgeOf)).not.toBeNull()
    })
  })
})

test.describe('DataTable, row actions', () => {
  test('are hidden until hover by default', async ({ story, page }) => {
    await story.open('components-datatable--expandable-rows')
    const row = page.getByRole('row').nth(3)
    // The opacity is on the cell's wrapper, not on each button.
    const actions = row.getByRole('button', { name: /^Edit / }).locator('..')
    await expect(actions).toHaveCSS('opacity', '0')
    await row.hover()
    await expect(actions).toHaveCSS('opacity', '1')
  })

  test('rowActionsVisible="always" draws them on every row', async ({ story, page }) => {
    await story.open('components-datatable--row-actions-always')
    const buttons = page.getByRole('table', { name: 'Tenants' }).getByRole('button', {
      name: /^(Resend invite|Open)$/,
    })
    await expect(buttons).toHaveCount(6)
    for (const button of await buttons.all()) {
      await expect(button.locator('..')).toHaveCSS('opacity', '1')
    }
  })
})

test.describe('DataTable, actions header', () => {
  const table = (page: Page) => page.getByRole('table', { name: 'Tenants' })
  const header = (page: Page) => table(page).getByRole('columnheader', { name: 'Actions' })

  /** Where a box ends: its right edge, in page pixels. */
  const rightEdge = async (target: Locator) => {
    const box = await target.boundingBox()
    return box!.x + box!.width
  }

  test('"visible" shows the word in the header style, right-aligned over the buttons', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--actions-header-visible')
    const th = header(page)
    const word = th.getByText('Actions')
    await expect(word).toBeVisible()
    await expect(word).not.toHaveClass(/sr-only/)
    await expect(th).toHaveCSS('text-align', 'right')

    // The same small caps as the other headers.
    const status = table(page).getByRole('columnheader', { name: 'Status' })
    for (const property of ['font-size', 'font-weight', 'letter-spacing', 'text-transform']) {
      const expected = await status
        .locator('span')
        .evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property)
      const actual = await word.evaluate(
        (el, p) => getComputedStyle(el).getPropertyValue(p),
        property,
      )
      expect(actual, property).toBe(expected)
    }
    await expect(word).toHaveCSS('color', await status.evaluate((el) => getComputedStyle(el).color))

    // It ends where the last button does, and sits over the buttons rather than over the name.
    const more = table(page).getByRole('button', { name: /^More actions for / })
    const edge = await rightEdge(word)
    expect(Math.abs(edge - (await rightEdge(more.first())))).toBeLessThanOrEqual(1.5)
    const nameCell = table(page).locator('tbody tr').first().getByRole('cell').first()
    expect(edge).toBeGreaterThan(await rightEdge(nameCell))
  })

  test('"visible" is still the one column header named Actions, with a cell of buttons under it', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--actions-header-visible')
    await expect(table(page).getByRole('columnheader')).toHaveCount(7)
    await expect(header(page)).toHaveCount(1)
    await expect(header(page)).toHaveAttribute('scope', 'col')
    await expect(table(page).getByRole('button', { name: /^Edit / })).toHaveCount(6)
  })

  test('"visible" holds in dark', async ({ story, page }) => {
    await story.open('components-datatable--actions-header-visible-dark', { mode: 'dark' })
    await expect(header(page).getByText('Actions')).toBeVisible()
    await expect(header(page).getByText('Actions')).toHaveCSS(
      'color',
      await table(page)
        .getByRole('columnheader', { name: 'Status' })
        .evaluate((el) => getComputedStyle(el).color),
    )
  })

  test('"hidden", the default, keeps the name for screen readers and shows nothing', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--actions-header-hidden')
    const th = header(page)
    // Still named Actions and still a header, so the column is announced.
    await expect(th).toHaveCount(1)
    await expect(table(page).getByRole('columnheader')).toHaveCount(7)
    // But the word takes no room: a 1px clipped box, not a label.
    const box = await th.getByText('Actions').boundingBox()
    expect(box!.width).toBeLessThanOrEqual(1)
    expect(box!.height).toBeLessThanOrEqual(1)
  })

  test('a table that does not ask for it keeps the hidden name', async ({ story, page }) => {
    await story.open('components-datatable--row-actions-always')
    await expect(header(page).getByText('Actions')).toHaveClass(/sr-only/)
  })
})

test.describe('DataTable, row actions as a list', () => {
  const table = (page: Page) => page.getByRole('table', { name: 'Tenants' })
  const dataRow = (page: Page, index: number) =>
    table(page)
      .getByRole('row')
      .nth(index + 1)
  const dots = (page: Page, index: number) =>
    dataRow(page, index).getByRole('button', { name: /^More actions for / })
  const buttonsIn = (page: Page, index: number) => dataRow(page, index).getByRole('button')
  const said = (page: Page) => page.getByRole('status')

  test('the first two actions are icon buttons, then the ⋯: three buttons a row', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--row-action-list')
    for (let index = 0; index < 6; index++) {
      await expect(buttonsIn(page, index)).toHaveCount(3)
    }
    const first = dataRow(page, 0)
    await expect(first.getByRole('button', { name: /^View details for / })).toBeVisible()
    await expect(first.getByRole('button', { name: /^Edit for / })).toBeVisible()
    await expect(dots(page, 0)).toBeVisible()
    // Not a text button: an icon button is a 32px box.
    const box = (await first.getByRole('button', { name: /^Edit for / }).boundingBox())!
    expect(box.width).toBe(32)
    await first.getByRole('button', { name: /^Edit for / }).click()
    await expect(said(page)).toHaveText(/^Editing /)
  })

  test('the column is sized for its buttons, so nothing spills left over the Created column', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--row-action-list')
    const cell = (await dataRow(page, 0).getByRole('cell').last().boundingBox())!
    const view = (await buttonsIn(page, 0).first().boundingBox())!
    expect(view.x).toBeGreaterThanOrEqual(cell.x)
  })

  test('the ⋯ opens the rest: a rule, a disabled item with its reason, a hidden one left out', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--row-action-list')
    // The first row is active: Copy tenant ID and a disabled Delete, no Resend invite.
    await dots(page, 0).click()
    await expect(dots(page, 0)).toHaveAttribute('aria-expanded', 'true')
    let menu = page.getByRole('menu')
    await expect(menu.getByRole('menuitem')).toHaveText([
      'Copy tenant ID',
      'Delete tenant…Suspend it first',
    ])
    await expect(menu.getByRole('separator')).toHaveCount(1)
    await expect(menu.getByRole('menuitem', { name: /Delete/ })).toBeDisabled()
    // Hangs below the ⋯, lined up with its right edge.
    const button = (await dots(page, 0).boundingBox())!
    const list = (await page.getByRole('dialog').boundingBox())!
    expect(list.y).toBeGreaterThan(button.y + button.height)
    expect(Math.abs(list.x + list.width - (button.x + button.width))).toBeLessThanOrEqual(1)
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(dots(page, 0)).toBeFocused()

    // The third is pending, so Resend invite is there; the fifth is suspended, so Delete is not disabled.
    await dots(page, 2).click()
    menu = page.getByRole('menu')
    await expect(menu.getByRole('menuitem')).toHaveText([
      'Copy tenant ID',
      'Resend invite',
      'Delete tenant…Suspend it first',
    ])
    await page.keyboard.press('Escape')
    await dots(page, 4).click()
    await expect(page.getByRole('menu').getByRole('menuitem', { name: /Delete/ })).toBeEnabled()
  })

  test('choosing an item runs it for that row, closes the menu and gives focus back to the ⋯', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--row-action-list')
    await dots(page, 3).click()
    await page.getByRole('menuitem', { name: 'Copy tenant ID' }).click()
    await expect(said(page)).toHaveText(/^Copied tnt_/)
    await expect(page.getByRole('menu')).toBeHidden()
    await expect(dots(page, 3)).toBeFocused()
  })

  test('the keyboard works the menu: Enter opens it, the arrows move, Escape closes', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--row-action-list')
    await dots(page, 2).focus()
    await page.keyboard.press('Enter')
    const items = page.getByRole('menuitem')
    await expect(items.first()).toBeVisible()
    await items.first().focus()
    await page.keyboard.press('ArrowDown')
    await expect(items.nth(1)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toBeHidden()
    await expect(dots(page, 2)).toBeFocused()
  })

  test('near the foot of the screen the menu opens upward', async ({ story, page }) => {
    await page.setViewportSize({ width: 1280, height: 430 })
    await story.open('components-datatable--row-action-list')
    await dots(page, 5).click()
    const button = (await dots(page, 5).boundingBox())!
    const list = (await page.getByRole('dialog').boundingBox())!
    expect(list.y + list.height).toBeLessThan(button.y)
    await page.keyboard.press('Escape')
    // And the first row, with room below, still opens downward.
    await dots(page, 0).click()
    const top = (await dots(page, 0).boundingBox())!
    expect((await page.getByRole('dialog').boundingBox())!.y).toBeGreaterThan(top.y + top.height)
  })

  test('showVisible={3} gives three buttons and a wider column', async ({ story, page }) => {
    await story.open('components-datatable--show-visible-three')
    await expect(buttonsIn(page, 0)).toHaveCount(4)
    await expect(
      dataRow(page, 0).getByRole('button', { name: /^Copy tenant ID for / }),
    ).toBeVisible()
    const cell = (await dataRow(page, 0).getByRole('cell').last().boundingBox())!
    const first = (await buttonsIn(page, 0).first().boundingBox())!
    expect(first.x).toBeGreaterThanOrEqual(cell.x)
    expect(cell.width).toBeGreaterThan(150)
  })

  test('showVisible={0} leaves only the ⋯, and enough of them leaves none', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--show-visible-none')
    await expect(buttonsIn(page, 0)).toHaveCount(1)
    await expect(dots(page, 0)).toBeVisible()
    await dots(page, 0).click()
    await expect(page.getByRole('menuitem').first()).toHaveText('View details')
    await page.keyboard.press('Escape')

    await story.open('components-datatable--show-visible-all')
    await expect(buttonsIn(page, 0)).toHaveCount(3)
    await expect(page.getByRole('button', { name: /^More actions/ })).toHaveCount(0)
  })

  test('an action with no icon is a text button, and the menu has no glyphs to go with it', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--text-buttons')
    const open = dataRow(page, 0).getByRole('button', { name: /^Open for / })
    await expect(open).toHaveText('Open')
    await expect(open.locator('svg')).toHaveCount(0)
    await dots(page, 0).click()
    await expect(page.getByRole('menuitem')).toHaveText(['Rename', 'Archive', 'Delete'])
    await expect(page.getByRole('menuitem').locator('svg')).toHaveCount(0)
    await expect(page.getByRole('separator')).toHaveCount(1)
  })

  test('the ⋯ stays while its menu is open, even with the pointer on the menu; the row actions otherwise hide', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--row-action-list-on-hover')
    const wrapper = dots(page, 1).locator('xpath=ancestor::div[1]')
    await expect(wrapper).toHaveCSS('opacity', '0')
    await dataRow(page, 1).hover()
    await expect(wrapper).toHaveCSS('opacity', '1')
    await dots(page, 1).click()
    await page.getByRole('menuitem').first().hover()
    await expect(wrapper).toHaveCSS('opacity', '1')
    await page.keyboard.press('Escape')
    // Focus is back on the ⋯, which keeps the row's actions showing; take it away and they hide.
    await expect(dots(page, 1)).toBeFocused()
    await expect(wrapper).toHaveCSS('opacity', '1')
    await dots(page, 1).blur()
    await page.mouse.move(5, 700)
    await expect(wrapper).toHaveCSS('opacity', '0')
  })

  test('the menu holds in dark', async ({ story, page }) => {
    await story.open('components-datatable--row-action-menu-open-dark', { mode: 'dark' })
    const menu = page.getByRole('menu')
    await expect(menu.getByRole('menuitem').first()).toBeVisible()
    const color = (el: Element) => getComputedStyle(el).color
    const danger = await menu
      .getByRole('menuitem', { name: /Delete/ })
      .locator('.font-semibold')
      .evaluate(color)
    const plain = await menu
      .getByRole('menuitem', { name: /Copy/ })
      .locator('.font-semibold')
      .evaluate(color)
    expect(danger).not.toBe(plain)
  })
})

test.describe('DataTable, row actions that go somewhere', () => {
  test('a primary link only where it applies, and the same two icons on every row', async ({
    story,
    page,
  }) => {
    await story.open('components-datatable--row-action-links')
    const rows = page.getByRole('table').locator('tbody tr')
    const pending = rows.filter({ has: page.getByRole('link', { name: /^Review for / }) }).first()
    await expect(pending.getByRole('link', { name: /^Review for / })).toHaveAttribute(
      'href',
      /^#review\//,
    )
    const without = rows
      .filter({ hasNot: page.getByRole('link', { name: /^Review for / }) })
      .first()
    for (const row of [pending, without]) {
      await expect(row.getByRole('link', { name: /^Edit for / })).toBeVisible()
      await expect(row.getByRole('button', { name: /^Copy tenant ID/ })).toHaveCount(0)
    }
  })

  test('a disabled icon says why in its tooltip, and does nothing', async ({ story, page }) => {
    await story.open('components-datatable--row-action-links')
    const off = page.locator('[aria-disabled="true"][title="Suspended"]').first()
    await expect(off).toBeVisible()
    await expect(off).toHaveAccessibleName(/^Open for /)
    await off.focus()
    await expect(off).toBeFocused()
  })
})
