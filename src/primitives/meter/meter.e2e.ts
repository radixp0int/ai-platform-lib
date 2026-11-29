import { expect, test } from '../../../tests/story'

test.describe('Meter', () => {
  test('says the figures, without a note while there is room', async ({ story }) => {
    const root = await story.open('primitives-meter--default')
    await expect(root).toContainText('212 of 500')
    await expect(root).not.toContainText('nearly full')
  })

  test('adds the note once nearly all is used', async ({ story }) => {
    const root = await story.open('primitives-meter--nearly-full')
    await expect(root).toContainText('468 of 500 · nearly full')
  })

  test('writes the figures the way format says', async ({ story }) => {
    const root = await story.open('primitives-meter--formatted')
    await expect(root).toContainText('38 GB of 50 GB · running low')
  })
})
