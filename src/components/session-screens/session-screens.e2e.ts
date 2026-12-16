import { expect, test } from '../../../tests/story'

const id = (name: string) => `components-sessionscreens--${name}`

test.describe('Session screens', () => {
  test('a sign-in error keeps the bar, and focus starts on its title', async ({ story, page }) => {
    await story.open(id('sign-in-error'))
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Sign-in error' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Try again' })).toBeFocused()
  })

  test('the signed-out bar is the logo and Sign in, with no hairline', async ({ story, page }) => {
    await story.open(id('signed-out'))
    const bar = page.getByRole('banner')
    await expect(bar.getByRole('link')).toHaveCount(2)
    await expect(bar.locator('span.w-px')).toHaveCount(0)
  })

  test('nothing in the bar can be reached while signing out', async ({ story, page }) => {
    await story.open(id('signing-out'))
    await page.keyboard.press('Tab')
    await expect(page.locator('header :focus')).toHaveCount(0)
    await expect(page.getByRole('progressbar', { name: 'Signing out' })).toBeVisible()
  })
})
