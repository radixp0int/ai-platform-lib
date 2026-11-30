import { expect, test } from '../../../tests/story'

test.describe('Toast', () => {
  test('the message is a status, at the bottom right', async ({ story }) => {
    const root = await story.open('primitives-toast--playground')
    const toast = root.getByRole('status')
    await expect(toast).toHaveText('Sync started for Pricing sheets API')
    await expect(toast).toHaveCSS('position', 'fixed')
    await expect(toast).toHaveCSS('right', '24px')
    await expect(toast).toHaveCSS('bottom', '24px')
  })

  test('an action sits beside the message and can be pressed', async ({ story }) => {
    for (const id of ['with-undo', 'corner-with-action']) {
      const root = await story.open(`primitives-toast--${id}`)
      await root.getByRole('status').getByRole('button', { name: 'Undo' }).click()
    }
  })

  test('it says what a button did, then goes', async ({ story }) => {
    const root = await story.open('primitives-toast--from-a-button')
    const toast = root.getByRole('status')
    await expect(toast).toHaveText('')
    await root.getByRole('button', { name: 'Download' }).click()
    await expect(toast).toHaveText('Downloaded sources.csv · 14 rows')
    await expect(toast).toHaveText('', { timeout: 4000 })
  })

  test('the bottom status is exposed before its first message', async ({ story }) => {
    const root = await story.open('primitives-toast--from-a-bottom-button')
    const toast = root.getByRole('status')
    await expect(toast).toHaveText('')
    await expect(toast).toHaveCSS('opacity', '0')
    await root.getByRole('button', { name: 'Download' }).click()
    await expect(toast).toHaveText('Downloaded sources.csv · 14 rows')
    await expect(toast).toHaveText('', { timeout: 4000 })
  })
})
