import { expect, test } from '../../../tests/story'

test.describe('PageSection', () => {
  test('is a region named by its title, with its content', async ({ story, page }) => {
    await story.open('components-page-section--default')
    const section = page.getByRole('region', { name: 'User feedback' })
    await expect(section).toContainText('What people thought of the answers')
    await expect(section).toContainText('The section’s cards go here.')
    await expect(section).toHaveAttribute('id', 'feedback')
  })

  test('puts actions in the heading row', async ({ story, page }) => {
    await story.open('components-page-section--with-actions')
    const button = page.getByRole('button', { name: 'Export' })
    const heading = page.getByRole('heading', { name: 'User feedback' })
    const a = (await button.boundingBox())!
    const b = (await heading.boundingBox())!
    expect(a.x).toBeGreaterThan(b.x + b.width)
  })

  test('a banded section is tinted', async ({ story, page }) => {
    await story.open('components-page-section--banded')
    const section = page.getByRole('region', { name: 'User feedback' })
    await expect(section).toHaveCSS('border-top-width', '1px')
  })
})
