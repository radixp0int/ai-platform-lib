import type { Page } from '@playwright/test'
import { expect, test } from '../../../tests/story'
import { APP_NAME, DEMO_USER, DEMO_USER_FIRST_NAME } from '../../fixtures/platform/user'

test.describe('Recipes/Chat', () => {
  test('lands on the greeting band with the composer lifted over it, suggestions and pick-up', async ({
    story,
    page,
  }) => {
    await story.open('recipes-chat--default')
    const heading = page.getByRole('heading', {
      level: 1,
      name: `What should we work on, ${DEMO_USER_FIRST_NAME}?`,
    })
    const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    await expect(heading).toBeVisible()
    const band = (await page.locator('header').filter({ has: heading }).boundingBox())!
    const composer = (await box.boundingBox())!
    // Lifted: the composer starts above the band's bottom edge.
    expect(composer.y).toBeLessThan(band.y + band.height)
    await expect(page.getByRole('group', { name: 'Suggestions' }).getByRole('button')).toHaveCount(
      4,
    )
    const pickUp = page.getByRole('region', { name: 'Pick up where you left off' })
    await expect(pickUp.getByRole('link')).toHaveCount(3)
  })

  for (const [width, height] of [
    [1440, 900],
    [1920, 1200],
    [1024, 768],
    [834, 1112],
    [390, 844],
  ]) {
    test(`a new chat’s box sits in the middle of a ${width} × ${height} window`, async ({
      story,
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await story.open('recipes-chat--default')
      const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
      await expect(box).toBeVisible()
      // The composer's card, which the textbox fills the top of.
      const card = (await box
        .locator('xpath=ancestor::div[contains(@class,"glass")][1]')
        .boundingBox())!
      const centre = (card.y + card.height / 2) / height
      expect(centre).toBeGreaterThan(0.4)
      expect(centre).toBeLessThan(0.56)
    })
  }

  for (const [width, height] of [
    [1512, 860],
    [1440, 800],
    [1366, 650],
    [1280, 600],
    [1024, 768],
    [834, 1112],
    [390, 745],
    [375, 667],
  ]) {
    test(`a new chat fits a ${width} × ${height} window without scrolling`, async ({
      story,
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await story.open('recipes-chat--default')
      const heading = page.getByRole('heading', { level: 1, name: /What should we work on/ })
      const scroller = heading.locator('xpath=ancestor::div[contains(@class,"overflow-y-auto")][1]')
      await expect.poll(() => scroller.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0)
      const suggestions = page.getByRole('group', { name: 'Suggestions' }).getByRole('button')
      await expect(suggestions.last()).toBeInViewport({ ratio: 1 })
      // Whatever is offered to pick up is whole.
      for (const row of await page
        .getByRole('region', { name: 'Pick up where you left off' })
        .getByRole('link')
        .all()) {
        await expect(row).toBeInViewport({ ratio: 1 })
      }
    })
  }

  for (const [width, height] of [
    [360, 640],
    [375, 667],
    [390, 745],
  ]) {
    test(`on a ${width} × ${height} phone a new chat still offers a chat to pick up`, async ({
      story,
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await story.open('recipes-chat--default')
      const pickUp = page.getByRole('region', { name: 'Pick up where you left off' })
      await expect(pickUp.getByRole('link').first()).toBeInViewport({ ratio: 1 })
      // The trail gives its room to the page.
      await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toBeHidden()
    })
  }

  test('a new chat opens at its top; a question takes the thread to its foot', async ({
    story,
    page,
  }) => {
    // Too short a window for the page, so it scrolls. Wide enough that the
    // Chat panel sits beside the page rather than over it.
    await page.setViewportSize({ width: 1280, height: 420 })
    await story.open('recipes-chat--default')
    const heading = page.getByRole('heading', {
      level: 1,
      name: `What should we work on, ${DEMO_USER_FIRST_NAME}?`,
    })
    await expect(heading).toBeInViewport()
    // The page's scroller, held on to: the thread takes the greeting's place in it.
    const scroller = (await heading
      .locator('xpath=ancestor::div[contains(@class,"overflow-y-auto")][1]')
      .elementHandle())!
    // The page is taller than this window, so there was somewhere to scroll to.
    expect(await scroller.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(0)
    await page.waitForTimeout(300)
    expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0)
    await page.getByRole('group', { name: 'Suggestions' }).getByRole('button').first().click()
    await expect
      .poll(() => scroller.evaluate((el) => el.scrollTop), { timeout: 15_000 })
      .toBeGreaterThan(0)
    await expect
      .poll(() => scroller.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
      .toBeLessThan(4)
  })

  test('a suggestion starts the thread: band with its title, notice docked over the composer', async ({
    story,
    page,
  }) => {
    await story.open('recipes-chat--default')
    await page
      .getByRole('group', { name: 'Suggestions' })
      .getByRole('button', { name: 'Which sources failed to sync this week?' })
      .click()
    await expect(
      page.getByRole('heading', { level: 2, name: 'Which sources failed to sync this week?' }),
    ).toBeVisible()
    const notice = page.getByText(`${APP_NAME} can make mistakes.`, { exact: true })
    await expect(notice).toBeVisible()
    const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    expect((await box.boundingBox())!.y).toBeGreaterThan((await notice.boundingBox())!.y)
    // The new chat is listed first under Today, and marked.
    const panel = page.getByRole('complementary', { name: 'Chat' })
    await expect(
      panel.getByRole('region', { name: 'Today' }).getByRole('button').first(),
    ).toHaveAccessibleName(/Which sources failed to sync this week\?/)
    // The answer arrives with its follow-ups on the rail.
    await expect(page.getByRole('list', { name: 'Suggested follow-ups' })).toBeVisible({
      timeout: 15_000,
    })
  })

  test('the next question reads what is picked, and records it', async ({ story, page }) => {
    await story.open('recipes-chat--default')
    const picker = page.getByRole('button', { name: 'All sources' })
    await picker.click()
    const dialog = page.getByRole('dialog', { name: 'Choose sources' })
    // Fourteen sources need no further filters, so there is no way to them.
    await expect(dialog.getByRole('button', { name: 'All filters' })).toHaveCount(0)
    await expect(dialog.getByRole('checkbox', { name: /Release notes/ })).toBeDisabled()
    await dialog.getByRole('checkbox', { name: /Vendor contracts/ }).check()
    await dialog.getByRole('checkbox', { name: /Pricing sheets API/ }).check()
    await dialog.getByRole('button', { name: '30 days' }).click()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(
      page.getByText('Your next question reads 2 sources, last 30 days: 70 documents.'),
    ).toBeVisible()
    await page.getByRole('group', { name: 'Suggestions' }).getByRole('button').first().click()
    await expect(page.getByText('Just now · Reading from 2 sources, last 30 days')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Filters used: 70 documents' })).toBeVisible()
    await page.getByRole('button', { name: 'Read all sources again' }).click()
    await page.getByRole('button', { name: 'Filters used: 70 documents, changed since' }).click()
    await page.getByRole('button', { name: 'Use these filters again' }).click()
    await expect(page.getByRole('button', { name: '2 sources, last 30 days' })).toBeVisible()
  })

  test('dismissing the notice brings back the disclaimer line', async ({ story, page }) => {
    await story.open('recipes-chat--conversation')
    await page.getByRole('button', { name: 'Dismiss this notice' }).click()
    await expect(page.getByText(`${APP_NAME} can make mistakes.`, { exact: true })).toHaveCount(0)
    await expect(
      page.getByText(`${APP_NAME} can make mistakes. Check sources before you act on an answer.`),
    ).toBeVisible()
  })

  test('a past chat shows its thread, the draft as a quote, and follow-ups on the rail', async ({
    story,
    page,
  }) => {
    await story.open('recipes-chat--conversation')
    await expect(
      page.getByRole('heading', { level: 2, name: 'Failed syncs this week and who owns them' }),
    ).toBeVisible()
    const quote = page.locator('blockquote').filter({ hasText: 'Hi Dana' })
    await expect(quote).toHaveCSS('font-style', 'italic')
    await expect(page.getByRole('list', { name: 'Suggested follow-ups' })).toBeVisible()
    const panel = page.getByRole('complementary', { name: 'Chat' })
    await expect(
      panel.getByRole('link', { name: /Failed syncs this week and who owns them/ }),
    ).toHaveAttribute('aria-current', 'page')
  })

  test('the Chat panel: search, the days, History, and New chat in its heading', async ({
    story,
    page,
  }) => {
    await story.open('recipes-chat--conversation')
    const panel = page.getByRole('complementary', { name: 'Chat' })
    for (const name of ['Pinned', 'Today', 'Yesterday', 'Previous 7 days']) {
      await expect(panel.getByText(name, { exact: true })).toBeVisible()
    }
    await panel.getByRole('searchbox', { name: 'Search chats' }).fill('runbook')
    await expect(panel.getByRole('link', { name: /Incident runbook/ })).toBeVisible()
    await expect(panel.getByRole('link', { name: /Expense policy/ })).toHaveCount(0)
    await panel.getByRole('searchbox', { name: 'Search chats' }).fill('')

    await panel.getByRole('button', { name: 'New chat' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: /What should we work on/ }),
    ).toBeVisible()

    await panel.getByRole('link', { name: /^History/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Chat history' })).toBeVisible()
  })

  test('at 1024 the panel starts closed and slides over the page', async ({ story, page }) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await story.open('recipes-chat--tablet')
    await expect(page.getByRole('complementary', { name: 'Chat' })).toHaveCount(0)
    await page.getByRole('navigation', { name: 'Apps' }).getByRole('link', { name: 'Chat' }).click()
    await expect(page.getByRole('complementary', { name: 'Chat' })).toHaveAttribute(
      'data-overlay',
      'true',
    )
  })
})

test.describe('Recipes/Chat, chat settings', () => {
  const dialog = (page: Page) => page.getByRole('dialog', { name: 'Settings' })
  const avatar = (page: Page) => page.getByRole('button', { name: DEMO_USER.name })
  const openFeatures = async (page: Page) => {
    await avatar(page).click()
    await page.getByRole('menuitem', { name: /Feature toggles/ }).click()
  }

  test('the avatar opens Chat features and the Chat panel has no settings shortcut', async ({
    story,
    page,
  }) => {
    await story.open('recipes-chat--default')
    const panel = page.getByRole('complementary', { name: 'Chat' })
    await expect(panel.getByRole('button', { name: 'New chat' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Chat settings' })).toHaveCount(0)
    await openFeatures(page)
    await expect(dialog(page).getByRole('heading', { name: 'Chat features' })).toBeVisible()
    await expect(
      dialog(page).getByRole('combobox', { name: 'Default while replying' }),
    ).toBeVisible()
    await expect(dialog(page).getByRole('switch', { name: /^Conversation map/ })).toBeVisible()
    await expect(dialog(page).getByRole('tab', { name: 'Conversation export' })).toBeVisible()
    await dialog(page).getByRole('button', { name: 'Done' }).click()
    await expect(dialog(page)).toHaveCount(0)
    await expect(avatar(page)).toBeFocused()
  })

  test('the saved send default is used, and the Queue button follows the queue style', async ({
    story,
    page,
  }) => {
    await story.open('recipes-chat--conversation')
    const builder = page.getByRole('button', { name: 'Queue a question' })
    // Advanced is the demo's default, and it has the button.
    await expect(builder).toBeVisible()
    await openFeatures(page)
    await dialog(page)
      .getByRole('radiogroup', { name: 'Queue style' })
      .getByRole('radio', { name: 'Simple' })
      .click()
    const choice = dialog(page).getByRole('combobox', { name: 'Default while replying' })
    await expect(choice).toHaveText('Wait for the reply')
    await choice.click()
    await expect(page.getByRole('option', { name: 'Add to the reply' })).toHaveCount(0)
    await page.getByRole('option', { name: 'Stop and send' }).click()
    await dialog(page).getByRole('button', { name: 'Done' }).click()
    await page.reload()
    await openFeatures(page)
    await expect(choice).toHaveText('Stop and send')
    await dialog(page).getByRole('button', { name: 'Done' }).click()

    const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    await box.fill('Check the source status again.')
    await box.press('Enter')
    await expect(page.getByRole('button', { name: 'Stop response' })).toBeVisible()
    await box.fill('Instead, summarize the most recent result.')
    await expect(page.getByRole('button', { name: 'Stop and send this message' })).toBeVisible()
    await expect(builder).toHaveCount(0)
    await box.press('Enter')
    await expect(
      page.getByText('Instead, summarize the most recent result.', { exact: true }),
    ).toBeVisible()
    await expect(page.getByRole('list', { name: 'Queued messages' })).toHaveCount(0)

    await openFeatures(page)
    await dialog(page)
      .getByRole('radiogroup', { name: 'Queue style' })
      .getByRole('radio', { name: 'Advanced' })
      .click()
    await dialog(page).getByRole('button', { name: 'Done' }).click()
    await expect(builder).toBeVisible()
  })

  test('Simple sends the edited message once after resuming a stopped queue', async ({
    story,
    page,
  }) => {
    await page.clock.install()
    await story.open('recipes-chat--conversation')
    await openFeatures(page)
    await dialog(page).getByRole('radio', { name: 'Simple', exact: true }).click()
    await dialog(page).getByRole('button', { name: 'Done' }).click()

    // Keep the first reply in flight until Stop holds the queued message.
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1_000))
    const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    const stop = page.getByRole('button', { name: 'Stop response' })
    const queue = page.getByRole('list', { name: 'Queued messages' })
    const messages = page.locator('[data-message-id]')
    const original = 'Check the source from last week.'
    const edited = 'Check the source from this morning.'

    await box.fill('Summarize the current status.')
    await box.press('Enter')
    await expect(stop).toBeVisible()
    await box.fill(original)
    await box.press('Enter')
    await expect(queue.getByText(original, { exact: true })).toBeVisible()
    await stop.click()

    await queue.getByText(original, { exact: true }).click()
    await expect(box).toHaveValue(original)
    await expect(queue).toHaveCount(0)
    await box.fill(edited)
    await box.press('Enter')
    await expect(queue.getByText(edited, { exact: true })).toBeVisible()
    await expect(messages.getByText(edited, { exact: true })).toHaveCount(0)

    await page.getByRole('button', { name: 'Send them' }).click()
    await page.clock.runFor(60_000)
    await expect(stop).toHaveCount(0)
    await expect(queue).toHaveCount(0)
    await expect(messages.getByText(original, { exact: true })).toHaveCount(0)
    await expect(messages.getByText(edited, { exact: true })).toHaveCount(1)
  })

  test('Add to the reply redirects the active reply when the responder supports it', async ({
    story,
    page,
  }) => {
    await story.open('recipes-chat--live-steering')
    await openFeatures(page)
    const choice = dialog(page).getByRole('combobox', { name: 'Default while replying' })
    await choice.click()
    await page.getByRole('option', { name: 'Add to the reply' }).click()
    await dialog(page).getByRole('button', { name: 'Done' }).click()

    const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    await box.fill('Summarize the results.')
    await box.press('Enter')
    await expect(page.getByText('I’m preparing your summary.')).toBeVisible()
    await box.fill('The latest result')
    await expect(page.getByRole('button', { name: 'Add this to the reply' })).toBeVisible()
    await box.press('Enter')
    await expect(
      page.getByRole('paragraph').filter({
        hasText: 'I’m preparing your summary. I’ll focus this reply on: The latest result',
      }),
    ).toBeVisible()
    await expect(page.getByText('The latest result', { exact: true })).toHaveCount(0)
    await expect(page.getByRole('list', { name: 'Queued messages' })).toHaveCount(0)
    await expect(box).toHaveValue('')
  })

  test('a tenant can disable a reply action without overwriting the saved preference', async ({
    story,
    page,
  }) => {
    await story.open('recipes-chat--conversation')
    await openFeatures(page)
    const choice = dialog(page).getByRole('combobox', { name: 'Default while replying' })
    await choice.click()
    await page.getByRole('option', { name: 'Stop and send' }).click()

    await story.open('recipes-chat--reply-actions-restricted')
    await openFeatures(page)
    await expect(choice).toHaveText('Wait for the reply')
    await choice.click()
    await expect(page.getByRole('option', { name: 'Stop and send' })).toBeDisabled()
    await choice.press('Escape')
    await dialog(page).getByRole('button', { name: 'Done' }).click()

    const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    await box.fill('Check the source status again.')
    await box.press('Enter')
    await expect(page.getByRole('button', { name: 'Stop response' })).toBeVisible()
    await box.fill('Summarize the most recent result.')
    await page.getByRole('button', { name: 'Send after the reply finishes' }).hover()
    await expect(page.getByRole('menuitem', { name: 'Stop and send' })).toBeDisabled()
    await box.press('Control+Enter')
    await expect(box).toHaveValue('Summarize the most recent result.')
    await box.press('Enter')
    await expect(
      page.getByRole('list', { name: 'Queued messages' }).getByRole('listitem'),
    ).toHaveCount(1)

    await story.open('recipes-chat--conversation')
    await openFeatures(page)
    await expect(choice).toHaveText('Stop and send')
  })

  test('switching suggested questions off takes them off the new chat', async ({ story, page }) => {
    await story.open('recipes-chat--default')
    const suggestions = page.getByRole('group', { name: 'Suggestions' })
    await expect(suggestions).toBeVisible()
    await openFeatures(page)
    await dialog(page)
      .getByRole('switch', { name: /^Suggested questions/ })
      .click()
    await expect(suggestions).toHaveCount(0)
    await dialog(page).getByRole('button', { name: 'Reset to defaults' }).click()
    await expect(suggestions).toBeVisible()
  })

  test('each switch takes its part out of the answers behind the dialog', async ({
    story,
    page,
  }) => {
    await story.open('recipes-chat--conversation')
    const reasoning = page.getByRole('button', { name: /^Thought for/ })
    const tool = page.getByRole('button', { name: 'sync_log.read' })
    const rating = page.getByRole('button', { name: 'Good response' })
    const timing = page.getByRole('button', { name: /^\d+\.\ds$/ })
    await expect(reasoning).toHaveCount(2)
    await expect(tool).toHaveCount(1)
    await expect(rating).toHaveCount(2)
    await expect(timing).toHaveCount(2)

    await openFeatures(page)
    const flip = (name: RegExp) => dialog(page).getByRole('switch', { name }).click()
    await flip(/^Reasoning/)
    await expect(
      page.getByRole('button', { name: /Thought for/, includeHidden: true }),
    ).toHaveCount(0)
    await flip(/^Steps the assistant took/)
    await flip(/^Message actions/)
    await dialog(page).getByRole('button', { name: 'Done' }).click()
    await expect(tool).toHaveCount(0)
    await expect(rating).toHaveCount(0)
    // Answer details are their own switch.
    await expect(timing).toHaveCount(2)
    await openFeatures(page)
    await flip(/^Answer details/)
    await dialog(page).getByRole('button', { name: 'Done' }).click()
    await expect(timing).toHaveCount(0)
  })

  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [834, 1112],
  ]) {
    test(`at ${width}, the avatar and rail open Settings with no ⋯ in Chat`, async ({
      story,
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await story.open('recipes-chat--export-admin')
      const panel = page.getByRole('complementary', { name: 'Chat' })
      const shortcut = page.getByRole('button', { name: 'Chat settings' })
      await expect(page.getByRole('button', { name: 'Export conversation' })).toBeVisible()
      await expect(shortcut).toHaveCount(0)
      if (await panel.isVisible())
        await panel.getByRole('button', { name: 'Collapse panel' }).click()
      await expect(panel).toHaveCount(0)
      await expect(shortcut).toHaveCount(0)
      await avatar(page).click()
      await page.getByRole('menuitem', { name: /User settings/ }).click()
      await expect(dialog(page).getByRole('heading', { name: 'Profile and look' })).toBeVisible()
      await dialog(page).getByRole('tab', { name: 'Conversation export' }).click()
      await expect(dialog(page).getByRole('switch', { name: /^Show Export/ })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog(page)).toHaveCount(0)
      await page.getByRole('button', { name: 'Settings', exact: true }).click()
      await expect(dialog(page).getByRole('heading', { name: 'Profile and look' })).toBeVisible()
      await page.keyboard.press('Escape')
      await openFeatures(page)
      await expect(dialog(page).getByRole('heading', { name: 'Chat features' })).toBeVisible()
    })
  }
})
