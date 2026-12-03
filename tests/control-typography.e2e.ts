import { expect, test } from './story'

test('button and input text preserves its size and scales with the root', async ({
  story,
  page,
}) => {
  await story.open('primitives-button--sizes')
  const small = page.getByRole('button', { name: 'Small 32' })
  const medium = page.getByRole('button', { name: 'Medium 36' })
  await expect(small).toHaveCSS('font-size', '12.5px')
  await expect(medium).toHaveCSS('font-size', '13px')
  await page.locator('html').evaluate((root) => {
    root.style.fontSize = '20px'
  })
  await expect(small).toHaveCSS('font-size', '15.625px')
  await expect(medium).toHaveCSS('font-size', '16.25px')

  for (const [id, role, name] of [
    ['primitives-textinput--playground', 'textbox', 'Tenant name'],
    ['primitives-textarea--playground', 'textbox', 'Instructions'],
    ['primitives-select--playground', 'combobox', 'Region'],
  ] as const) {
    await story.open(id)
    const control = page.getByRole(role, { name })
    await expect(control).toHaveCSS('font-size', '13px')
    await page.locator('html').evaluate((root) => {
      root.style.fontSize = '20px'
    })
    await expect(control).toHaveCSS('font-size', '16.25px')
  }
})
