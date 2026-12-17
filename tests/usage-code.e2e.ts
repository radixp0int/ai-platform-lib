import { readFileSync } from 'node:fs'
import { expect, test } from './story'

// What the examples import from is the package's own name.
const PACKAGE_NAME = (
  JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { name: string }
).name
const FROM_PACKAGE = `from '${PACKAGE_NAME}'`

// The built Storybook shows each component story's usage code
// (.storybook/usage-code). What it generates is checked in usage-code.test.ts;
// this is that it reaches the page.

test('Show code on a component’s Docs page gives the whole example', async ({ story, page }) => {
  await page.goto('/iframe.html?id=components-datagrid--docs&viewMode=docs')
  const example = page.locator('#anchor--components-datagrid--everything')
  await example.locator('button', { hasText: 'Show code' }).click()
  const code = example.locator('pre').first()
  await expect(code).toContainText(FROM_PACKAGE)
  await expect(code).toContainText('searchLabel="Search and filter tenants"')
  await expect(code).toContainText('function TenantsGrid(')
  expect(story.errors).toEqual([])
})

test('an args-only story names its import above Storybook’s element', async ({ story, page }) => {
  await page.goto('/iframe.html?id=primitives-button--docs&viewMode=docs')
  const example = page.locator('#anchor--primary--primitives-button--playground')
  await example.locator('button', { hasText: 'Show code' }).click()
  const code = example.locator('pre').first()
  await expect(code).toContainText('<Button')
  await expect(code).toContainText('onClick={() => {}}')
  // The import line once, above the element.
  expect((await code.innerText()).split(FROM_PACKAGE)).toHaveLength(2)
  expect(story.errors).toEqual([])
})

test('the Code panel shows the same example beside a story', async ({ story, page }) => {
  await page.goto('/?path=/story/components-datagrid--everything')
  await page.getByRole('tab', { name: 'Code' }).click()
  await expect(page.locator('#storybook-panel-root')).toContainText(FROM_PACKAGE)
  expect(story.errors).toEqual([])
})
