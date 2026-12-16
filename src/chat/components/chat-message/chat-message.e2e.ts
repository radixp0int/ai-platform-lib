import { expect, test } from '../../../../tests/story'

test.describe('ChatMessage', () => {
  test('an answer carries its citations as buttons that name the reference', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-chatmessage--answer')
    await expect(page.getByRole('button', { name: 'Open reference 1' }).first()).toBeVisible()
    await expect(page.getByRole('table')).toBeVisible()
  })

  test('the reasoning folds away and comes back', async ({ story, page }) => {
    await story.open('chat-components-chatmessage--answer')
    const thought = page.getByRole('button', { name: 'Thought for 3s' })
    const text = page.getByText('The policy sets a first-reply target in hours.')
    const wasOpen = (await thought.getAttribute('aria-expanded')) === 'true'
    await thought.click()
    await expect(thought).toHaveAttribute('aria-expanded', String(!wasOpen))
    await thought.click()
    await expect(thought).toHaveAttribute('aria-expanded', String(wasOpen))
    await expect(text).toBeAttached()
  })

  test('a failed turn says what went wrong and offers a retry', async ({ story, page }) => {
    await story.open('chat-components-chatmessage--failed')
    await expect(page.getByRole('alert')).toContainText('The connection to the model was lost.')
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
  })

  test('a streaming turn has no actions yet', async ({ story, page }) => {
    await story.open('chat-components-chatmessage--streaming')
    await expect(page.getByRole('button', { name: 'Regenerate' })).toHaveCount(0)
  })

  test('regenerate is there when the host handles it, and gone when it does not', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-chatmessage--answer')
    await expect(page.getByRole('button', { name: 'Regenerate response' })).toBeVisible()

    await story.open('chat-components-chatmessage--without-regenerate')
    await expect(page.getByRole('button', { name: 'Regenerate response' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Good response' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copy response' })).toBeVisible()
  })

  test('a vote on record opens pressed', async ({ story, page }) => {
    await story.open('chat-components-chatmessage--with-recorded-vote')
    await expect(page.getByRole('button', { name: 'Poor response' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.getByRole('button', { name: 'Good response' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  test("the reader's own message can be copied", async ({ story, page }) => {
    await story.open('chat-components-chatmessage--question')
    await expect(page.getByRole('button', { name: 'Copy question' })).toBeAttached()
  })

  test('a host can pass the quote look through to the answer', async ({ story, page }) => {
    await story.open('chat-components-chatmessage--with-quote')
    await expect(page.getByRole('blockquote')).toHaveCSS('border-left-width', '2px')
    await expect(page.getByRole('blockquote')).toHaveCSS('font-style', 'italic')

    await story.open('chat-components-chatmessage--with-accent-quote')
    const quote = page.getByRole('blockquote')
    await expect(quote).toHaveCSS('border-left-width', '3px')
    await expect(quote).toHaveCSS('font-style', 'normal')
    await expect(quote).toHaveCSS('padding', '12px 14px')
    // The citation inside the quote is still a chip.
    await expect(quote.getByRole('button', { name: 'Open reference 3' })).toBeVisible()
  })

  test('a turn waiting for its first event says it is working on it', async ({ story, page }) => {
    await story.open('chat-components-chatmessage--waiting-for-first-event')
    await expect(page.getByRole('status')).toContainText('Working on it…')
    // No reasoning yet, so no toggle: the words stand where it will.
    await expect(page.getByRole('button', { name: /Thinking|Thought/ })).toHaveCount(0)
  })

  test('a host can pass its own pending words, and steps, through', async ({ story, page }) => {
    await story.open('chat-components-chatmessage--custom-pending-wording')
    await expect(page.getByRole('status')).toContainText('Checking your sources…')
    await expect(page.getByRole('status')).toContainText('Still checking…', { timeout: 7_000 })
  })

  test('a null pendingLabel leaves only the orb', async ({ story, page }) => {
    await story.open('chat-components-chatmessage--no-pending-wording')
    await page.waitForTimeout(600)
    await expect(page.getByRole('status')).toHaveCount(0)
  })

  test('the note under a stopped reply and the action row can be reworded', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-chatmessage--custom-message-wording')
    await expect(page.getByText('You stopped this reply')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copy answer' })).toBeAttached()
    await expect(page.getByRole('button', { name: 'Ask again' })).toHaveAttribute(
      'title',
      'Try again',
    )
    await expect(page.getByRole('button', { name: 'Helpful', exact: true })).toBeAttached()
    await expect(page.getByRole('button', { name: 'Not helpful', exact: true })).toBeAttached()
  })

  test('a running tool call can be reworded', async ({ story, page }) => {
    await story.open('chat-components-chatmessage--custom-tool-wording')
    await expect(page.getByText('Looking in tickets.stats…')).toBeVisible()
  })

  test('a failed turn’s verdict and retry button can be reworded', async ({ story, page }) => {
    await story.open('chat-components-chatmessage--custom-trace-wording')
    await expect(page.getByRole('alert')).toContainText('No answer this time.')
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  })
})

test.describe('ChatMessage copy', () => {
  test('a cited answer copies with or without its citations', async ({ story, page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await story.open('chat-components-chatmessage--answer')
    const clipboard = () => page.evaluate(() => navigator.clipboard.readText())

    await page.getByRole('button', { name: 'Copy response' }).click()
    await page.getByRole('menuitem', { name: 'Copy with citations' }).click()
    expect(await clipboard()).toMatch(/\[1\][\s\S]*Sources:\n\[1\] /)

    await page.getByRole('button', { name: /Copy response|Copied/ }).click()
    await page.getByRole('menuitem', { name: 'Copy without citations' }).click()
    expect(await clipboard()).not.toMatch(/\[\d+\]|Sources:/)
  })
})
