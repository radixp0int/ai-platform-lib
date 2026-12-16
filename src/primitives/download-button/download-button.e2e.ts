import { lookAtPng } from '../../../tests/png'
import { expect, test } from '../../../tests/story'

test.describe('DownloadButton', () => {
  test('it saves a PNG of the card it sits in, named for the file', async ({ story, page }) => {
    await story.open('primitives-downloadbutton--finds-its-target')
    const card = page.getByRole('region', { name: 'Tickets' })
    const box = (await card.boundingBox())!
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      card.getByRole('button', { name: 'Download as PNG' }).click(),
    ])
    expect(download.suggestedFilename()).toBe('tickets-closed-per-week.png')
    const look = await lookAtPng(page, download)
    expect(Math.abs(look.width - Math.ceil(box.width) * 2)).toBeLessThanOrEqual(4)
    expect(look.colours).toBeGreaterThan(5)
    await expect(card.getByRole('status')).toHaveText('Downloaded')
  })

  test('a host that keeps the file gets it, and the browser saves nothing', async ({
    story,
    page,
  }) => {
    await story.open('primitives-downloadbutton--host-takes-the-file')
    let saved = false
    page.on('download', () => (saved = true))
    const button = page.getByRole('button', { name: 'Download as PNG' })
    await button.click()
    await expect(page.getByText(/^tickets-closed-per-week\.png, \d+ KB, not saved$/)).toBeVisible()
    // Back at rest, saying nothing: the host shows what happened.
    await expect(button).toBeEnabled()
    await expect(page.getByRole('status')).toBeEmpty()
    expect(saved).toBe(false)
  })

  test('a custom label names the button', async ({ story, page }) => {
    await story.open('primitives-downloadbutton--custom-labels')
    await expect(page.getByRole('button', { name: 'Guardar como imagen' })).toBeVisible()
  })
})
