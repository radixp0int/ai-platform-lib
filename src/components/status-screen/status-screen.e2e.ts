import { expect, test } from '../../../tests/story'

const id = (name: string) => `components-statusscreen--${name}`

test.describe('StatusScreen', () => {
  test('centres the message in the room it is given', async ({ story, page }) => {
    await story.open(id('default'))
    const heading = (await page.getByRole('heading', { level: 1 }).boundingBox())!
    expect(Math.abs(heading.x + heading.width / 2 - 640)).toBeLessThanOrEqual(1)
    expect(heading.y).toBeGreaterThan(80)
  })

  test('opens the raw error from the keyboard', async ({ story, page }) => {
    await story.open(id('framed'))
    const raw = page.getByText('ExportError', { exact: false })
    await expect(raw).toBeHidden()
    await page.getByText('Error details').focus()
    await page.keyboard.press('Enter')
    await expect(raw).toBeVisible()
  })

  test('stacks the actions of a framed screen across the card', async ({ story, page }) => {
    await story.open(id('framed'))
    const button = (await page.getByRole('button', { name: 'Try again' }).boundingBox())!
    const summary = (await page.locator('details').boundingBox())!
    expect(button.width).toBeCloseTo(summary.width, 0)
  })
})
