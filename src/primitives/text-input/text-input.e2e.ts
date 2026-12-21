import { expect, test } from '../../../tests/story'
import { expectEdgesFocusInput, pressBoxEdge } from '../../../tests/box-click'

test.describe('TextInput', () => {
  test('it takes typing', async ({ story, page }) => {
    await story.open('primitives-textinput--playground')
    const input = page.getByRole('textbox', { name: 'Tenant name' })
    await input.fill('Crestview Builders')
    await expect(input).toHaveValue('Crestview Builders')
  })

  test('the clear button empties a search field', async ({ story, page }) => {
    await story.open('primitives-textinput--search-with-clear')
    const input = page.getByRole('textbox', { name: 'Search tenants' })
    await expect(input).toHaveValue('crestview')
    await page.getByRole('button', { name: 'Clear tenant search' }).click()
    await expect(input).toHaveValue('')
  })

  test('invalid and disabled are reported', async ({ story, page }) => {
    await story.open('primitives-textinput--invalid')
    await expect(page.getByRole('textbox', { name: 'Tenant name' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    await story.open('primitives-textinput--disabled')
    await expect(page.getByRole('textbox', { name: 'Tenant name' })).toBeDisabled()
  })

  test('a value that breaks its pattern is marked once the field is left, and follows the value after', async ({
    story,
    page,
  }) => {
    await story.open('primitives-textinput--pattern')
    const input = page.getByRole('textbox', { name: 'Region code' })
    // The story's play step has already visited the field and left it.
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(await input.evaluate((el: HTMLInputElement) => el.checkValidity())).toBe(false)

    await input.fill('USA')
    await expect(input).not.toHaveAttribute('aria-invalid', 'true')
    expect(await input.evaluate((el: HTMLInputElement) => el.checkValidity())).toBe(true)

    await input.fill('US')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
  })

  test('the three sizes are 32, 36 and 44 pixels tall', async ({ story, page }) => {
    await story.open('primitives-textinput--sizes')
    const heights = []
    for (const placeholder of ['Small', 'Medium', 'Large']) {
      const box = await page.getByPlaceholder(placeholder).locator('xpath=..').boundingBox()
      heights.push(box?.height)
    }
    expect(heights).toEqual([32, 36, 44])
  })

  test('a valid value is confirmed in a status the field is described by', async ({
    story,
    page,
  }) => {
    await story.open('primitives-textinput--valid')
    await expect(page.getByRole('status')).toHaveText('Tenant name is available.')
  })
})

test('inset focus stays visible inside a clipped container', async ({ story, page }) => {
  await story.open('primitives-textinput--inset-focus')
  await page.keyboard.press('Tab')
  const input = page.getByRole('textbox', { name: 'Tenant name' })
  await input.focus()
  await expect(input).toBeFocused()
  await expect
    .poll(() => input.locator('..').evaluate((el) => getComputedStyle(el).boxShadow))
    .toContain('inset')
})

test.describe('TextInput click area', () => {
  test('a press in the padding of any size puts focus in the input', async ({ story, page }) => {
    await story.open('primitives-textinput--sizes')
    for (const placeholder of ['Small', 'Medium', 'Large']) {
      await expectEdgesFocusInput(page, page.getByPlaceholder(placeholder), [
        'top',
        'bottom',
        'left',
        'right',
      ])
    }
  })

  test('the caret goes where a press in the input would put it', async ({ story, page }) => {
    await story.open('primitives-textinput--playground')
    const input = page.getByRole('textbox', { name: 'Tenant name' })
    await input.fill('Crestview Builders')
    await pressBoxEdge(page, input.locator('xpath=..'), 'left')
    await expect(input).toBeFocused()
    expect(await input.evaluate((el: HTMLInputElement) => el.selectionStart)).toBe(0)
    await pressBoxEdge(page, input.locator('xpath=..'), 'right')
    await expect(input).toBeFocused()
    expect(await input.evaluate((el: HTMLInputElement) => el.selectionStart)).toBe(
      'Crestview Builders'.length,
    )
  })

  test('a press on the icon, a chip or the hint puts focus in the input', async ({
    story,
    page,
  }) => {
    await story.open('primitives-textinput--prefix-and-suffix')
    const input = page.getByRole('textbox', { name: 'Search and filter' })
    const box = input.locator('xpath=..')
    for (const part of [
      box.locator('svg').first(),
      box.getByText('status: Active'),
      box.locator('kbd'),
    ]) {
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
      await part.click()
      await expect(input).toBeFocused()
    }
  })

  test('the clear button still clears, and a press in the input still selects', async ({
    story,
    page,
  }) => {
    await story.open('primitives-textinput--search-with-clear')
    const input = page.getByRole('textbox', { name: 'Search tenants' })
    // Double-click picks a word: the press must reach the input untouched.
    await input.dblclick()
    expect(
      await input.evaluate((el: HTMLInputElement) => el.selectionEnd! - el.selectionStart!),
    ).toBe('crestview'.length)
    await page.getByRole('button', { name: 'Clear tenant search' }).click()
    await expect(input).toHaveValue('')
  })

  test('a disabled input takes no focus from a press on its box', async ({ story, page }) => {
    await story.open('primitives-textinput--disabled')
    const input = page.getByRole('textbox', { name: 'Tenant name' })
    await pressBoxEdge(page, input.locator('xpath=..'), 'left')
    await expect(input).not.toBeFocused()
  })

  test('the box shows the text cursor, and the clear button keeps its own', async ({
    story,
    page,
  }) => {
    await story.open('primitives-textinput--search-with-clear')
    const input = page.getByRole('textbox', { name: 'Search tenants' })
    const cursorOf = (locator: typeof input) =>
      locator.evaluate((el) => getComputedStyle(el).cursor)
    expect(await cursorOf(input.locator('xpath=..'))).toBe('text')
    expect(await cursorOf(page.getByRole('button', { name: 'Clear tenant search' }))).not.toBe(
      'text',
    )
  })
})
