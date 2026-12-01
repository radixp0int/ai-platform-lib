import { expect, test } from '../../../../tests/story'

test.describe('ResumeList', () => {
  test('is a region of links under its heading', async ({ story, page }) => {
    await story.open('chat-components-resume-list--default')
    const list = page.getByRole('region', { name: 'Pick up where you left off' })
    await expect(list.getByRole('link')).toHaveCount(2)
    await expect(list.getByRole('link').first()).toHaveAttribute('href', '#refunds')
  })

  test('takes the host’s heading', async ({ story, page }) => {
    await story.open('chat-components-resume-list--own-glyph')
    await expect(page.getByRole('heading', { name: 'Waiting for you' })).toBeVisible()
  })

  test('rows are reached from the keyboard', async ({ story, page }) => {
    await story.open('chat-components-resume-list--titles-only')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Warranty on bulk orders' })).toBeFocused()
  })

  test('fit: only the rows that fit whole can be seen or reached', async ({ story, page }) => {
    await story.open('chat-components-resume-list--fit')
    const list = page.getByRole('region', { name: 'Pick up where you left off' })
    await expect(list.getByRole('link')).toHaveCount(2)
    const room = page.getByTestId('room')
    await room.evaluate((el) => (el.style.height = '20rem'))
    await expect(list.getByRole('link')).toHaveCount(4)
    // Too little room for one row: no heading over nothing.
    await room.evaluate((el) => (el.style.height = '4rem'))
    await expect(list).toHaveCount(0)
  })
})
