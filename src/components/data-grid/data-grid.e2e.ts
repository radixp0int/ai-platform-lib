import type { Locator, Page } from '@playwright/test'
import { expect, test } from '../../../tests/story'
import { findCutOff, findTruncated } from '../../../tests/layout'

const id = (name: string) => `components-datagrid--${name}`
const search = (page: Page) => page.getByRole('combobox', { name: 'Search and filter tenants' })
/** The quick picks, as opposed to the panel's own groups. */
const quick = (page: Page) => page.getByRole('group', { name: 'Search and filter tenants' })
const suggestions = (page: Page) => page.getByRole('listbox', { name: 'Search and filter tenants' })
const table = (page: Page) => page.getByRole('table', { name: 'Tenants' })
const bodyRows = (page: Page) => table(page).locator('tbody tr')

const box = async (locator: Locator) => {
  const b = await locator.boundingBox()
  if (!b) throw new Error('not drawn')
  return b
}

test.describe('DataGrid, the search box', () => {
  test('clicking it while empty offers the quick picks, and a pick becomes a chip', async ({
    story,
    page,
  }) => {
    await story.open(id('everything'))
    await search(page).click()
    const picks = quick(page)
    await expect(picks.getByRole('group', { name: 'Status' })).toBeVisible()
    await picks.getByRole('button', { name: /^Pending/ }).click()
    await expect(page.getByTitle('status: Pending', { exact: true })).toBeVisible()
    await expect(table(page).getByText('Active')).toHaveCount(0)
  })

  test('typing shows values from the data first, and Enter picks the top one', async ({
    story,
    page,
  }) => {
    await story.open(id('everything'))
    await search(page).fill('bay')
    const list = suggestions(page)
    const first = list.getByRole('option').first()
    await expect(first).toContainText('Bayshore Foods')
    await expect(first).toContainText('in Name')
    await expect(list.getByRole('option', { name: /Search for/ })).toBeVisible()
    await search(page).press('Enter')
    await expect(page.getByTitle('name is Bayshore Foods', { exact: true })).toBeVisible()
    await expect(bodyRows(page)).toHaveCount(1)
    await expect(bodyRows(page).first()).toContainText('Bayshore Foods')
  })

  test('after a pick, clicking the box again brings the quick picks back', async ({
    story,
    page,
  }) => {
    await story.open(id('everything'))
    await search(page).fill('bay')
    await search(page).press('Enter')
    await expect(quick(page)).toHaveCount(0)
    await search(page).click()
    await expect(quick(page).getByRole('group', { name: 'Status' })).toBeVisible()
  })

  test('Backspace in the empty box removes the last chip', async ({ story, page }) => {
    await story.open(id('everything'))
    await search(page).fill('bay')
    await search(page).press('Enter')
    await search(page).press('Backspace')
    await expect(page.getByTitle('name is Bayshore Foods', { exact: true })).toHaveCount(0)
  })
})

test.describe('DataGrid, a simple list', () => {
  test('has search, pagination and a CSV button, and no panel or selection', async ({
    story,
    page,
  }) => {
    await story.open(id('simple-list'))
    await expect(page.getByRole('button', { name: /^Filters/ })).toHaveCount(0)
    await expect(table(page).getByRole('checkbox')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Export CSV' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Pagination' })).toBeVisible()
    // No dates or small filters: clicking the empty box offers nothing until you type.
    await search(page).click()
    await expect(quick(page)).toHaveCount(0)
    await search(page).fill('crest')
    await search(page).press('Enter')
    await expect(bodyRows(page)).toHaveCount(1)
  })
})

test.describe('DataGrid, the docked panel', () => {
  // A page of rows, and an empty list at its least height: either way the table decides.
  for (const name of ['everything', 'states']) {
    test(`is exactly as tall as the table beside it (${name})`, async ({ story, page }) => {
      await story.open(id(name))
      const panel = page.getByRole('region', { name: 'Filters' })
      // The panel and the table are the two columns of one frame.
      const tableColumn = panel.locator('xpath=following-sibling::div[1]')
      const [p, t] = await Promise.all([box(panel), box(tableColumn)])
      expect(Math.abs(p.height - t.height)).toBeLessThanOrEqual(1)
      expect(Math.abs(p.y - t.y)).toBeLessThanOrEqual(1)
    })
  }

  for (const width of [1280, 1440]) {
    test(`with the panel docked, nothing is cut off at ${width}px`, async ({ story, page }) => {
      await page.setViewportSize({ width, height: 900 })
      await story.open(id('everything'))
      await expect(page.getByRole('region', { name: 'Filters' })).toBeVisible()
      expect(await findCutOff(page)).toEqual([])
      // A column header that loses its words to an ellipsis cannot be read.
      const truncated = await findTruncated(page)
      expect(
        truncated.filter((line) => line.startsWith('header')),
        'column headers',
      ).toEqual([])
      expect(
        truncated.filter((line) => line.startsWith('panel')),
        'text in the panel',
      ).toEqual([])
    })
  }

  test('the pin survives closing the panel, and unpinning floats it over the table', async ({
    story,
    page,
  }) => {
    await story.open(id('everything'))
    const panel = page.getByRole('region', { name: 'Filters' })
    await page.getByRole('button', { name: /^Filters/ }).click()
    await expect(panel).toHaveCount(0)
    await page.getByRole('button', { name: /^Filters/ }).click()
    await expect(page.getByRole('button', { name: /^Unpin filters/ })).toBeVisible()
    await page.getByRole('button', { name: /^Unpin filters/ }).click()
    await expect(page.getByRole('button', { name: 'Close filters' })).toBeVisible()
  })
})

test.describe('DataGrid, narrow layouts', () => {
  test.use({ hasTouch: true })

  for (const width of [1024, 820, 768, 390]) {
    test(`keeps the table and toolbar usable at ${width}px`, async ({ story, page }) => {
      await page.setViewportSize({ width, height: 900 })
      await story.open(id('everything'))

      const trigger = page.getByRole('button', { name: 'Filters', exact: true })
      const panel = page.getByRole('region', { name: 'Filters' })
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(panel).toHaveCount(0)
      await expect(search(page)).toBeInViewport()
      await expect(page.getByRole('button', { name: 'Export' })).toBeInViewport()
      await expect(page.getByRole('button', { name: 'Next' })).toBeInViewport()
      if (width >= 768) {
        for (const header of ['Tier', 'Primary contact', 'Created']) {
          await expect(table(page).getByRole('columnheader', { name: header })).toBeInViewport({
            ratio: 1,
          })
        }
      }
      expect(await findCutOff(page)).toEqual([])
      expect((await findTruncated(page)).filter((line) => line.startsWith('header'))).toEqual([])

      if (width >= 768) {
        await trigger.tap()
        await expect(panel.getByRole('button', { name: 'Done' })).toBeInViewport()
        const [filters, rows] = await Promise.all([box(panel), box(table(page))])
        expect(filters.x).toBeCloseTo(rows.x, 0)
        expect(filters.width).toBeCloseTo(rows.width, 0)
        expect(filters.y + filters.height).toBeCloseTo(rows.y, 0)
        expect(await findCutOff(page)).toEqual([])
      }
    })
  }

  test('a touch filter updates the table and persists through resizing', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 820, height: 900 })
    await story.open(id('everything'))
    const trigger = page.getByRole('button', { name: /^Filters/ })
    const panel = page.getByRole('region', { name: 'Filters' })
    await trigger.tap()
    await panel.getByText('Pending', { exact: true }).tap()
    await expect(bodyRows(page)).toHaveCount(3)
    await table(page).getByRole('button', { name: 'Name', exact: true }).tap()
    await expect(bodyRows(page).first()).toContainText('Pinnacle Studios')
    await expect(panel).toBeVisible()
    await panel.getByRole('button', { name: 'Done' }).tap()
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()
    // Narrow, so the chip has folded into the count.
    await expect(page.getByTitle('status: Pending', { exact: true })).toBeHidden()
    await expect(trigger).toHaveAccessibleName(/^Filters 1 ?applied$/)
    await expect(bodyRows(page)).toHaveCount(3)

    await page.setViewportSize({ width: 1440, height: 900 })
    await expect(panel.getByRole('button', { name: /^Unpin filters/ })).toBeVisible()
    await expect(panel.getByRole('checkbox', { name: /^Pending/ })).toBeChecked()

    await panel.getByRole('checkbox', { name: /^Pending/ }).focus()
    await page.setViewportSize({ width: 820, height: 900 })
    await expect(trigger).toBeFocused()
    await expect(panel).toBeHidden()
    await trigger.tap()
    const reset = panel.getByRole('button', { name: 'Reset' })
    await reset.tap()
    await reset.focus()
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(bodyRows(page)).toHaveCount(8)
  })

  test('custom dates open the inline panel in a narrow host on a desktop', async ({
    story,
    page,
  }) => {
    await story.open(id('everything'))
    await page.locator('#storybook-root').evaluate((root) => {
      root.style.maxWidth = '800px'
    })
    const trigger = page.getByRole('button', { name: 'Filters', exact: true })
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await search(page).click()
    await quick(page).getByRole('button', { name: 'Custom Created' }).click()
    const panel = page.getByRole('region', { name: 'Filters' })
    await expect(panel.getByRole('button', { name: 'Last 30 days' })).toBeVisible()
    await panel.getByRole('button', { name: 'Open calendar' }).click()
    const calendar = page.getByRole('dialog', { name: 'Created' })
    await expect(calendar.getByRole('gridcell').and(calendar.locator(':focus'))).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(calendar).toBeHidden()
    await expect(panel).toBeVisible()
    await panel.getByRole('button', { name: 'Done' }).click()
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()
  })
})

test.describe('DataGrid, selection limits', () => {
  test('maxSelections 1 draws radios, and a new pick replaces the last', async ({
    story,
    page,
  }) => {
    await story.open(id('pick-one'))
    await expect(table(page).getByRole('checkbox')).toHaveCount(0)
    await page.getByRole('radio', { name: 'Select Crestview Builders' }).check()
    await expect(page.getByTestId('picked')).toContainText('Crestview Builders')
    // A click anywhere on the row picks it.
    await bodyRows(page).filter({ hasText: 'Capstone Travel' }).getByText('Capstone Travel').click()
    await expect(page.getByRole('radio', { name: 'Select Capstone Travel' })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'Select Crestview Builders' })).not.toBeChecked()
    await expect(page.getByText('Capstone Travel selected')).toBeVisible()
  })
})

test.describe('DataGrid, pagination', () => {
  test('pages through the rows, and rows per page changes the page size', async ({
    story,
    page,
  }) => {
    await story.open(id('everything'))
    await expect(page.getByText('1–8 of 14')).toBeVisible()
    await expect(bodyRows(page)).toHaveCount(8)
    await page.getByRole('button', { name: /^Next/ }).click()
    await expect(page.getByText('9–14 of 14')).toBeVisible()
    await expect(bodyRows(page)).toHaveCount(6)
    await page.getByRole('combobox', { name: 'Rows' }).click()
    await page.getByRole('option', { name: '15', exact: true }).click()
    await expect(page.getByText('1–14 of 14')).toBeVisible()
    await expect(bodyRows(page)).toHaveCount(14)
  })

  test('a filter goes back to page 1 and the range follows it', async ({ story, page }) => {
    await story.open(id('everything'))
    await page.getByRole('button', { name: /^Next/ }).click()
    await search(page).click()
    await quick(page)
      .getByRole('button', { name: /^Pending/ })
      .click()
    await expect(page.getByText('1–3 of 3')).toBeVisible()
  })

  test('is hidden while there are no rows at all', async ({ story, page }) => {
    await story.open(id('states'))
    await expect(page.getByRole('combobox', { name: 'Rows' })).toHaveCount(0)
  })
})

test.describe('DataGrid, export', () => {
  test('two formats make a menu that downloads the chosen one', async ({ story, page }) => {
    await story.open(id('everything'))
    await page.getByRole('button', { name: 'Export' }).click()
    const download = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: /JSON/ }).click()
    expect((await download).suggestedFilename()).toBe('tenants.json')
  })

  test('with rows selected, the menu asks which rows and starts on the selection', async ({
    story,
    page,
  }) => {
    await story.open(id('everything'))
    const boxes = table(page).locator('tbody').getByRole('checkbox')
    await boxes.nth(0).check()
    await boxes.nth(1).check()
    await page.getByRole('button', { name: 'Export' }).click()
    await expect(page.getByRole('radio', { name: /Selected/ })).toBeChecked()
    await expect(page.getByRole('radio', { name: /All matching/ })).toBeVisible()
  })

  test('one format and no selection is a plain button', async ({ story, page }) => {
    await story.open(id('pick-one'))
    const button = page.getByRole('button', { name: 'Export CSV' })
    await expect(button).not.toHaveAttribute('aria-haspopup')
    const download = page.waitForEvent('download')
    await button.click()
    expect((await download).suggestedFilename()).toBe('tenants.csv')
  })
})

test.describe('DataGrid, states', () => {
  const states = ['Loading', 'Refreshing', 'Nothing yet', 'No match', 'Error'] as const

  for (const name of states) {
    test(`${name} keeps the rows area at least 22rem tall`, async ({ story, page }) => {
      await story.open(id('states'))
      await page.getByRole('button', { name, exact: true }).click()
      const body = await box(table(page).locator('xpath=..'))
      const head = await box(table(page).locator('thead'))
      expect(body.height - head.height).toBeGreaterThanOrEqual(22 * 16 - 1)
    })
  }

  test('loading is placeholders, and refreshing keeps the rows and runs two lines', async ({
    story,
    page,
  }) => {
    await story.open(id('states'))
    const lines = page.locator('[data-loading-line]')
    await page.getByRole('button', { name: 'Loading', exact: true }).click()
    await expect(table(page)).toHaveAttribute('aria-busy', 'true')
    await expect(lines).toHaveCount(0)
    await expect(table(page).getByText('Bayshore Foods')).toHaveCount(0)

    await page.getByRole('button', { name: 'Refreshing', exact: true }).click()
    await expect(table(page)).toHaveAttribute('aria-busy', 'true')
    await expect(lines).toHaveCount(2)
    await expect(table(page).getByText('Bayshore Foods')).toBeVisible()

    await page.getByRole('button', { name: 'Nothing yet', exact: true }).click()
    await expect(lines).toHaveCount(0)
    await expect(table(page)).not.toHaveAttribute('aria-busy')
  })

  test('nothing yet offers the host’s action', async ({ story, page }) => {
    await story.open(id('states'))
    await expect(page.getByText('No tenants yet')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add tenant' })).toBeVisible()
  })

  test('no match lists the filters, and Clear all brings the rows back', async ({
    story,
    page,
  }) => {
    await story.open(id('states'))
    await page.getByRole('button', { name: 'No match', exact: true }).click()
    await expect(page.getByText('No tenants match')).toBeVisible()
    await page.getByRole('button', { name: 'Clear all filters' }).click()
    await expect(bodyRows(page)).toHaveCount(8)
  })

  test('an error is not shown as empty, and offers Try again', async ({ story, page }) => {
    await story.open(id('states'))
    await page.getByRole('button', { name: 'Error', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('Couldn’t load tenants')
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByText('Try again pressed 1×')).toBeVisible()
  })
})

test.describe('DataGrid, the search shortcut', () => {
  const platforms = [
    ['Win32', 'Ctrl+K', 'Control+k'],
    ['MacIntel', '⌘K', 'Meta+k'],
  ] as const

  for (const [platform, label, keys] of platforms) {
    test(`on ${platform} the badge says ${label}, and that key jumps to the search box`, async ({
      story,
      page,
    }) => {
      await page.addInitScript((name) => {
        Object.defineProperty(Navigator.prototype, 'platform', { get: () => name })
      }, platform)
      await story.open(id('everything'))
      await expect(page.getByText(label, { exact: true })).toBeVisible()
      // The listener is attached just after the first paint, so keep pressing until it is there.
      await expect(async () => {
        await page.keyboard.press(keys)
        await expect(search(page)).toBeFocused({ timeout: 300 })
      }).toPass()
    })
  }

  test('searchShortcut="/" jumps on a slash, and a slash typed in the box stays text', async ({
    story,
    page,
  }) => {
    await story.open(id('search-shortcut'))
    await expect(page.getByText('/', { exact: true })).toBeVisible()
    await expect(async () => {
      await page.keyboard.press('/')
      await expect(search(page)).toBeFocused({ timeout: 300 })
    }).toPass()
    await page.keyboard.type('a/b')
    await expect(search(page)).toHaveValue('a/b')
  })
})

test.describe('DataGrid, chips folded into the count', () => {
  const filters = (page: Page) => page.getByRole('button', { name: /^Filters/ })
  const focused = (page: Page) => page.evaluate(() => document.activeElement?.tagName)

  test('settles when something after the search box wraps as they fold', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 900 })
    await story.open(id('everything'))
    const box = page.getByRole('combobox', { name: 'Search and filter tenants' })
    for (const text of ['alder', 'group']) {
      await box.fill(text)
      await box.press('Enter')
    }
    // Stands in for a wide `toolbarEnd`, then counts how often the chips change.
    const changes = await page.evaluate(async () => {
      const field = document.querySelector<HTMLElement>('[data-omnibox-field]')!
      const end = document.createElement('div')
      end.style.cssText = 'width:332px;height:44px;flex-shrink:0'
      field.parentElement!.parentElement!.append(end)
      const frames = (n: number) =>
        new Promise<void>((done) => {
          const next = () => (n-- ? requestAnimationFrame(next) : done())
          next()
        })
      await frames(20)
      let count = 0
      const watch = new MutationObserver((list) => (count += list.length))
      watch.observe(field, { subtree: true, attributeFilter: ['class'] })
      await frames(30)
      watch.disconnect()
      return count
    })
    expect(changes).toBe(0)
  })

  test('keeps focus when removing them in the panel brings them back', async ({ story, page }) => {
    await page.setViewportSize({ width: 1000, height: 900 })
    await story.open(id('folded-filters'))
    await expect(filters(page)).toHaveAccessibleName(/applied/)
    await filters(page).click()
    const applied = page.locator('[data-applied-filters]')
    while (await applied.count()) {
      await applied
        .getByRole('button', { name: /^Remove/ })
        .first()
        .press('Enter')
      expect(await focused(page)).not.toBe('BODY')
    }
    await expect(filters(page)).not.toHaveAccessibleName(/applied/)
  })

  test('Escape from inside the floating panel returns to Filters', async ({ story, page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await story.open(id('folded-filters'))
    await filters(page).click()
    const panel = page.getByRole('region', { name: 'Filters' })
    await panel.getByRole('checkbox').first().focus()
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(filters(page)).toBeFocused()
  })
})
