import { expect, test } from '../../../tests/story'

test.describe('Stepper', () => {
  test('it is an ordered list with the current step marked', async ({ story, page }) => {
    await story.open('primitives-stepper--default')
    const list = page.getByRole('list', { name: 'Steps' })
    await expect(list.getByRole('listitem')).toHaveText([/Source/, /Connect/, /Schedule/, /Review/])
    await expect(list.locator('[aria-current="step"]')).toHaveText(/Connect/)
  })

  test('exactly one step is current, first and last included', async ({ story, page }) => {
    await story.open('primitives-stepper--first-step')
    await expect(page.locator('[aria-current="step"]')).toHaveText(/Source/)
    await story.open('primitives-stepper--last-step')
    await expect(page.locator('[aria-current="step"]')).toHaveText(/Review/)
    await expect(page.locator('[aria-current="step"]')).toHaveCount(1)
  })

  test('it follows the flow that drives it', async ({ story, page }) => {
    await story.open('primitives-stepper--driven-by-a-flow')
    const current = page.locator('[aria-current="step"]')
    await expect(current).toHaveText(/Source/)
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(current).toHaveText(/Connect/)
    await page.getByRole('button', { name: 'Go back' }).click()
    await expect(current).toHaveText(/Source/)
  })

  test('with onSelect a step can be picked, and the current one cannot', async ({
    story,
    page,
  }) => {
    await story.open('primitives-stepper--clickable')
    const current = page.locator('[aria-current="step"]')
    await expect(current).toHaveText(/Schedule/)
    await expect(current.getByRole('button')).toHaveCount(0)
    await page.getByRole('button', { name: /Source/ }).click()
    await expect(current).toHaveText(/Source/)
  })

  test('on a narrow screen the steps run across instead of down', async ({ story, page }) => {
    await page.setViewportSize({ width: 700, height: 800 })
    await story.open('primitives-stepper--default')
    const items = page.getByRole('list', { name: 'Steps' }).getByRole('listitem')
    const [first, second] = [
      (await items.nth(0).boundingBox())!,
      (await items.nth(1).boundingBox())!,
    ]
    expect(second.x).toBeGreaterThan(first.x)
    expect(second.y).toBe(first.y)
  })

  test('on a phone only the current step keeps its label', async ({ story, page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await story.open('primitives-stepper--horizontal')
    await expect(page.getByText('Schedule', { exact: true })).toBeVisible()
    await expect(page.getByText('Source', { exact: true })).toBeHidden()
    const cell = page.getByRole('list', { name: 'Steps' })
    expect((await cell.boundingBox())!.width).toBeLessThanOrEqual(375)
  })

  test('in a band the steps are bars across the row, with the name and summary under each', async ({
    story,
    page,
  }) => {
    await story.open('primitives-stepper--band')
    const items = page.getByRole('list', { name: 'Steps' }).getByRole('listitem')
    const boxes = await Promise.all([0, 1, 2, 3].map((i) => items.nth(i).boundingBox()))
    expect(new Set(boxes.map((box) => box!.y)).size).toBe(1)
    expect(new Set(boxes.map((box) => box!.width)).size).toBe(1)
    await expect(items.nth(0)).toContainText('Support articles')
    await expect(items.nth(2)).toHaveAttribute('aria-current', 'step')
  })

  test('a failed step is red in the band and says so', async ({ story, page }) => {
    await story.open('primitives-stepper--band-failed')
    const items = page.getByRole('list', { name: 'Steps' }).getByRole('listitem')
    await expect(items.nth(3)).toContainText('Needs attention')
    const bar = (index: number) =>
      items
        .nth(index)
        .locator('span[aria-hidden]')
        .first()
        .evaluate((element) => getComputedStyle(element).backgroundColor)
    expect(await bar(3)).not.toBe(await bar(0))
    expect(await bar(0)).toBe(await bar(1))
  })

  test('in a band a phone keeps the bars and one line saying which step this is', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await story.open('primitives-stepper--band')
    await expect(page.getByText('Step 3 of 4')).toBeVisible()
    await expect(page.getByText('Schedule', { exact: true })).toHaveCount(1)
    const list = page.getByRole('list', { name: 'Steps' })
    expect((await list.boundingBox())!.height).toBeLessThan(12)
  })
})
