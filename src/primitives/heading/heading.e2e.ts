import { expect, test } from '../../../tests/story'

test('named heading sizes render through the shared type scale', async ({ story, page }) => {
  await story.open('primitives-heading--extra-extra-small')
  await expect(page.getByRole('heading', { level: 3, name: 'Small heading' })).toHaveCSS(
    'font-size',
    '10px',
  )
  await story.open('primitives-heading--extra-large')
  await expect(page.getByRole('heading', { level: 2, name: 'Large heading' })).toHaveCSS(
    'font-size',
    '20px',
  )
  await page.locator('html').evaluate((root) => {
    root.style.fontSize = '20px'
  })
  await expect(page.getByRole('heading', { level: 2, name: 'Large heading' })).toHaveCSS(
    'font-size',
    '25px',
  )
  await story.open('primitives-heading--extra-extra-small')
  await page.locator('html').evaluate((root) => {
    root.style.fontSize = '20px'
  })
  await expect(page.getByRole('heading', { level: 3, name: 'Small heading' })).toHaveCSS(
    'font-size',
    '12.5px',
  )
})

test('type tokens scale with the root size and use the shared line-height ratio', async ({
  story,
  page,
}) => {
  await story.open('primitives-heading--type-scale')
  const extraSmall = page.getByText('Extra-extra-small text')
  const control = page.getByText('Control text')
  const body = page.getByText('Body text')
  await expect(extraSmall).toHaveCSS('font-size', '10px')
  await expect(control).toHaveCSS('font-size', '13.5px')
  await expect(body).toHaveCSS('font-size', '15px')
  await expect(control).toHaveCSS('line-height', '20.25px')
  await page.locator('html').evaluate((root) => {
    root.style.fontSize = '20px'
  })
  await expect(extraSmall).toHaveCSS('font-size', '12.5px')
  await expect(control).toHaveCSS('font-size', '16.875px')
  await expect(body).toHaveCSS('font-size', '18.75px')
  await expect(control).toHaveCSS('line-height', '25.3125px')
})
