import { expect, test } from '../../../tests/story'

const id = (name: string) => `primitives-progressline--${name}`

test.describe('ProgressLine', () => {
  test('moves a light along the line', async ({ story, page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await story.open(id('default'))
    const light = page.getByRole('progressbar', { name: 'Signing out' }).locator('span')
    await expect(light).toHaveCSS('animation-name', 'comet')
  })

  test('lights the whole line evenly with reduced motion', async ({ story, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await story.open(id('default'))
    const line = page.getByRole('progressbar')
    const light = line.locator('span')
    await expect(light).toHaveCSS('animation-name', 'none')
    expect((await light.boundingBox())!.width).toBeCloseTo((await line.boundingBox())!.width, 0)
  })
})
