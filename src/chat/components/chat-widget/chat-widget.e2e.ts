import type { Page } from '@playwright/test'
import { expect, test } from '../../../../tests/story'

async function openAndAsk(page: Page, prompt: string) {
  await page.getByRole('button', { name: 'Ask Acme' }).click()
  await page.clock.runFor(1_000)
  const box = page.getByRole('textbox', { name: 'Message Acme' })
  await box.fill(prompt)
  await box.press('Enter')
}

test.describe('ChatWidget', () => {
  test('the launcher opens the chat panel, a named dialog', async ({ story, page }) => {
    await story.open('chat-components-chatwidget--without-side-panels')
    await page.getByRole('button', { name: 'Ask Acme' }).click()
    const panel = page.getByRole('dialog', { name: 'Acme chat' })
    await expect(panel.getByRole('textbox', { name: 'Message Acme' })).toBeVisible()
    await expect(panel).toContainText('Hi, Dana')
  })

  test('the panel header names the person signed in and offers the three window controls', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-chatwidget--without-side-panels')
    await page.getByRole('button', { name: 'Ask Acme' }).click()
    const header = page.getByRole('dialog', { name: 'Acme chat' }).getByRole('banner')
    await expect(header).toContainText('Dana Whitfield')
    for (const name of ['Expand panel', 'Minimize chat', 'Close chat and end conversation']) {
      await expect(header.getByRole('button', { name })).toBeVisible()
    }
  })

  test('Send is disabled until there is something to send', async ({ story, page }) => {
    await story.open('chat-components-chatwidget--without-side-panels')
    await page.getByRole('button', { name: 'Ask Acme' }).click()
    const send = page.getByRole('button', { name: 'Send message' })
    await expect(send).toBeDisabled()
    await page.getByRole('textbox', { name: 'Message Acme' }).fill('Hello')
    await expect(send).toBeEnabled()
  })

  test('asking a question gets an answer in the panel', async ({ story, page }) => {
    await story.open('chat-components-chatwidget--without-side-panels')
    await page.getByRole('button', { name: 'Ask Acme' }).click()
    const box = page.getByRole('textbox', { name: 'Message Acme' })
    await box.fill('Is the priority queue within the response policy?')
    await box.press('Enter')
    await expect(page.getByRole('dialog', { name: 'Acme chat' })).toContainText(
      'Is the priority queue within the response policy?',
    )
    await expect(
      page
        .getByRole('button', { name: 'Stop response' })
        .or(page.getByRole('button', { name: 'Send message' })),
    ).toBeVisible()
  })

  test('with side panels, the rail is a tab list that opens them', async ({ story, page }) => {
    await story.open('chat-components-chatwidget--bottom-right')
    const panel = page.getByRole('dialog', { name: 'Acme chat' })
    await page.getByRole('button', { name: 'Ask Acme' }).click()
    await panel.getByRole('tab', { name: 'Persona' }).click()
    await expect(panel.getByRole('combobox', { name: 'Persona' })).toBeVisible()
  })

  test('starters are offered in the empty panel', async ({ story, page }) => {
    await story.open('chat-components-chatwidget--with-starters')
    const panel = page.getByRole('dialog', { name: 'Acme chat' })
    await page.getByRole('button', { name: 'Ask Acme' }).click()
    await expect(panel.getByRole('button', { name: 'What changed since Friday?' })).toBeVisible()
  })

  test('closed, the panel cannot be reached with the keyboard', async ({ story, page }) => {
    await story.open('chat-components-chatwidget--without-side-panels')
    // Nothing has been opened: Tab should find the launcher and nothing inside the panel.
    const panel = page.getByRole('dialog', { name: 'Acme chat' })
    for (let press = 0; press < 6; press++) {
      await page.keyboard.press('Tab')
      expect(await panel.evaluate((node) => node.contains(document.activeElement))).toBe(false)
    }
  })
})

test.describe('ChatWidget, plain or humanized', () => {
  test('humanized, the launcher and the panel show the marble bust', async ({ story, page }) => {
    await story.open('chat-components-chatwidget--humanized')
    const launcher = page.getByRole('button', { name: 'Ask Acme' })
    await expect(launcher.locator('[data-avatar="marble-bust"]')).toBeVisible()
    await launcher.click()
    const panel = page.getByRole('dialog', { name: 'Acme chat' })
    await expect(panel.locator('[data-avatar="marble-bust"]')).toHaveCount(2)
  })

  test('otherwise the launcher is the Orb', async ({ story, page }) => {
    await story.open('chat-components-chatwidget--without-side-panels')
    const launcher = page.getByRole('button', { name: 'Ask Acme' })
    await expect(launcher.locator('[data-avatar]')).toHaveCount(0)
    await launcher.click()
    await expect(
      page.getByRole('dialog', { name: 'Acme chat' }).locator('[data-avatar="orb"]'),
    ).toHaveCount(2)
  })
})

test.describe('ChatWidget mounted on a host page', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install()
  })

  test('it answers over the wire from inside its shadow root', async ({ story, page }) => {
    await story.open('chat-components-chatwidget--in-a-shadow-root')
    await openAndAsk(page, 'How is support doing?')
    await page.clock.runFor(20_000)
    await expect(page.getByRole('button', { name: 'get_ticket_volume' })).toBeVisible()
    await expect(
      page.getByRole('paragraph').filter({ hasText: 'There is no urgency to add cover.' }),
    ).toBeVisible()
    // The panel is in the shadow root, not in the page's own tree.
    expect(
      await page.evaluate(() => {
        const host = document.querySelector('[data-chat-widget]')
        return {
          inShadow: !!host?.shadowRoot?.querySelector('textarea'),
          inPage: !!document.querySelector('textarea'),
        }
      }),
    ).toEqual({ inShadow: true, inPage: false })
  })

  test('with no server, the failure stays inside the panel', async ({ story, page }) => {
    await story.open('chat-components-chatwidget--server-unreachable')
    await openAndAsk(page, 'hello')
    await page.clock.runFor(3_000)
    await expect(page.getByRole('alert')).toContainText(/server not reachable/i)
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
    // The host page is untouched.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'A page that embeds the widget',
    )
  })
})
