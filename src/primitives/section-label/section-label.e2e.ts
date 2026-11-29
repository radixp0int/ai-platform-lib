import { expect, test } from '../../../tests/story'

test.describe('SectionLabel', () => {
  test('it is drawn in small capitals without changing the text itself', async ({ story }) => {
    const root = await story.open('primitives-sectionlabel--playground')
    const label = root.getByText('Details', { exact: true })
    await expect(label).toHaveCSS('text-transform', 'uppercase')
    await expect(label).toHaveCSS('font-size', '11px')
  })

  test('the caution tone has its own colour', async ({ story }) => {
    const colour = async (id: string, text: string) => {
      const root = await story.open(`primitives-sectionlabel--${id}`)
      return root.getByText(text, { exact: true }).evaluate((node) => getComputedStyle(node).color)
    }
    expect(await colour('playground', 'Details')).not.toBe(
      await colour('caution', 'Policy exception'),
    )
  })

  test('each size is its own step down, and can be a heading', async ({ story }) => {
    const root = await story.open('primitives-sectionlabel--sizes')
    await expect(root.getByText('Details')).toHaveCSS('font-size', '11px')
    await expect(root.getByText('Active filters')).toHaveCSS('font-size', '10px')
    const heading = root.getByRole('heading', { level: 2, name: 'Pick up where you left off' })
    await expect(heading).toHaveCSS('font-size', '10.5px')
  })

  test('in a panel each label sits above the block it names', async ({ story }) => {
    const root = await story.open('primitives-sectionlabel--in-a-panel')
    const label = (await root.getByText('Details', { exact: true }).boundingBox())!
    const block = (await root.getByText('Assigned to Dana Whitfield').boundingBox())!
    expect(label.y + label.height).toBeLessThanOrEqual(block.y)
  })
})
