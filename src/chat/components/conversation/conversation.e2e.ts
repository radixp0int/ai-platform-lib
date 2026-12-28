import type { Page } from '@playwright/test'
import { expect, test } from '../../../../tests/story'
import { APP_NAME } from '../../../fixtures/platform/user'

async function ask(page: Page, prompt: string) {
  const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
  await box.fill(prompt)
  await box.press('Enter')
}

const unreachable = /server not reachable/i

test.describe('Conversation', () => {
  test('a canned responder answers without a socket', async ({ story, page }) => {
    await page.clock.install()
    await story.open('chat-components-conversation--empty')
    await ask(page, 'hello')
    await page.clock.runFor(60_000)
    await expect(page.getByRole('button', { name: 'Copy response' })).toBeVisible()
  })

  test('empty, it greets, then the composer, then the suggestions', async ({ story, page }) => {
    await story.open('chat-components-conversation--empty')
    const heading = page.getByRole('heading', { name: 'Good morning, Joe' })
    const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    const rows = page.getByRole('region', { name: 'Suggested for today' })
    await expect(heading).toBeVisible()
    const [h, b, r] = await Promise.all(
      [heading, box, rows].map(async (l) => (await l.boundingBox())!),
    )
    expect(b.y).toBeGreaterThan(h.y)
    expect(r.y).toBeGreaterThan(b.y)
  })

  test('the assistant types the first suggestion, and its row lights up', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-conversation--empty')
    await expect(page.locator('[data-ghost-prompt]')).toHaveText(
      'What changed in the support queue since Friday?',
    )
    await expect(
      page.getByRole('region', { name: 'Suggested for today' }).locator('[data-active]'),
    ).toHaveAccessibleName(/^What changed in the support queue since Friday\?/)
  })

  test('Tab takes the suggestion without sending it', async ({ story, page }) => {
    await story.open('chat-components-conversation--empty')
    await expect(page.getByText('Tab to use', { exact: true })).toBeVisible()
    const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    await box.focus()
    await box.press('Tab')
    await expect(box).toHaveValue('What changed in the support queue since Friday?')
    await expect(page.getByRole('region', { name: 'Suggested for today' })).toBeVisible()
    await expect(
      page.getByRole('region', { name: 'Suggested for today' }).locator('[data-active]'),
    ).toHaveCount(0)
  })

  test('asking a question starts the transcript and docks the composer', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-conversation--empty')
    const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    const before = (await box.boundingBox())!.y
    await box.fill('Is the priority queue within the response policy right now?')
    await box.press('Enter')
    await expect(page.getByRole('heading', { name: 'Good morning, Joe' })).toHaveCount(0)
    await expect(
      page.getByText('Is the priority queue within the response policy right now?'),
    ).toBeVisible()
    const docked = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    await expect.poll(async () => (await docked.boundingBox())!.y).toBeGreaterThan(before)
  })

  test('picking a suggestion asks it', async ({ story, page }) => {
    await story.open('chat-components-conversation--empty')
    await page.getByRole('button', { name: /^Which invoices are due this week\?/ }).click()
    await expect(page.getByText('Which invoices are due this week?').first()).toBeVisible()
    await expect(page.getByRole('region', { name: 'Suggested for today' })).toHaveCount(0)
  })

  test('an answered exchange shows the disclaimer under the composer', async ({ story, page }) => {
    await story.open('chat-components-conversation--answered')
    await expect(page.getByText('AI can make mistakes. Verify important details.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Send message' })).toBeVisible()
  })

  test('while streaming, queued questions wait in a dock above the composer', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-conversation--with-queued-questions')
    const dock = page.getByRole('list', { name: 'Queued messages' })
    await expect(dock.getByRole('listitem')).toHaveCount(3)
    const composer = (await page
      .getByRole('textbox', { name: `Message ${APP_NAME}` })
      .boundingBox())!
    expect((await dock.boundingBox())!.y).toBeLessThan(composer.y)
    await expect(page.getByRole('button', { name: 'Stop response' })).toBeVisible()
  })

  test('a failed turn offers a retry in the transcript', async ({ story, page }) => {
    await story.open('chat-components-conversation--failed-turn')
    await expect(page.getByRole('alert')).toContainText('The connection to the model was lost.')
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
  })

  test('`landing` lays out the empty page around the composer', async ({ story, page }) => {
    await story.open('chat-components-conversation--landing')
    const heading = page.getByRole('heading', { name: 'What should we work on?' })
    const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    await expect(heading).toBeVisible()
    await expect(box).toBeVisible()
    // The library's own empty state steps aside.
    await expect(page.getByRole('region', { name: 'Suggested for today' })).toHaveCount(0)
    expect((await box.boundingBox())!.y).toBeGreaterThan((await heading.boundingBox())!.y)
  })

  test('`notice` docks above the composer and the disclaimer steps aside', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-conversation--with-notice')
    const notice = page.getByText('Acme can make mistakes.', { exact: true })
    const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    await expect(notice).toBeVisible()
    expect((await box.boundingBox())!.y).toBeGreaterThan((await notice.boundingBox())!.y)
    await expect(page.getByText('AI can make mistakes. Verify important details.')).toHaveCount(0)
    await expect(page.locator('blockquote')).toHaveCSS('font-style', 'italic')
  })
})

// The network stories run the real WebSocket responder against a simulated
// server, on timers. The clock is installed before the story loads, so each
// test decides how much time passes.
test.describe('Conversation over a simulated network', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install()
  })

  test('each story says what its network will do', async ({ story }) => {
    const root = await story.open('chat-components-conversation--server-unreachable')
    await expect(root).toContainText('Every connection is refused')
  })

  test('a healthy server streams tool calls, then the answer and its trace', async ({
    story,
    page,
  }) => {
    const root = await story.open('chat-components-conversation--healthy-server')
    await ask(page, 'How is support doing?')

    await page.clock.runFor(2_000)
    await expect(page.getByRole('button', { name: 'get_ticket_volume' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Stop response' })).toBeVisible()

    await page.clock.runFor(18_000)
    await expect(page.getByRole('button', { name: 'get_reply_times' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'get_queue_mix' })).toBeVisible()
    await expect(root).toContainText('There is no urgency to add cover.')
    // The model and token count only exist on the wire's closing summary.
    await expect(root).toContainText('acme-sim · 412 tokens')
    await expect(
      page.getByRole('button', { name: 'What would moving two people to access tickets change?' }),
    ).toBeVisible()
  })

  test('a tool that fails is shown with its reason, and the answer still arrives', async ({
    story,
    page,
  }) => {
    const root = await story.open('chat-components-conversation--healthy-server')
    await ask(page, 'Give me a quote')
    await page.clock.runFor(15_000)
    await expect(root).toContainText('Upstream timed out after 5s')
    await expect(root).toContainText('carton CTN-40 was $0.84 each')
    await expect(page.getByRole('button', { name: /recovered/ })).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('problems the server reports with the answer land on the trace', async ({ story, page }) => {
    const root = await story.open('chat-components-conversation--healthy-server')
    await ask(page, 'show me a degraded answer')
    await page.clock.runFor(15_000)
    await expect(root).toContainText('4 hours')
    await expect(root).toContainText('Search fell back to the secondary index')
    await expect(root).toContainText('Results were not reranked')
  })

  test('a server that gives up mid-answer leaves the partial answer and a Retry', async ({
    story,
    page,
  }) => {
    const root = await story.open('chat-components-conversation--healthy-server')
    await ask(page, 'make an error')
    await page.clock.runFor(12_000)
    await expect(root).toContainText('The open tickets would take roughly 6 days to clear')
    await expect(page.getByRole('alert')).toContainText('The model stopped responding.')
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
  })

  test('a slow connection waits, can be stopped, and gets there in the end', async ({
    story,
    page,
  }) => {
    const root = await story.open('chat-components-conversation--slow-connection')
    await ask(page, 'hello')

    // Still connecting: nothing has arrived, and the turn can be stopped.
    await page.clock.runFor(2_000)
    await expect(page.getByRole('button', { name: 'Stop response' })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Thought for/ })).toHaveCount(0)

    await page.clock.runFor(120_000)
    await expect(page.getByRole('button', { name: /^Thought for/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copy response' })).toBeVisible()
    await expect(root).not.toContainText(unreachable)
  })

  test('an unreachable server fails the turn, and Retry fails again', async ({ story, page }) => {
    await story.open('chat-components-conversation--server-unreachable')
    await ask(page, 'hello')
    await page.clock.runFor(3_000)
    await expect(page.getByRole('alert')).toContainText(unreachable)

    await page.getByRole('button', { name: 'Retry' }).click()
    await page.clock.runFor(3_000)
    await expect(page.getByRole('alert')).toContainText(unreachable)
    await expect(page.getByRole('button', { name: 'Copy response' })).toHaveCount(0)
    // The failure stays with the turn: the next question can still be written.
    await expect(page.getByRole('textbox', { name: `Message ${APP_NAME}` })).toBeEnabled()
  })

  test('Retry gets through when the second connection is accepted', async ({ story, page }) => {
    await story.open('chat-components-conversation--retry-succeeds')
    await ask(page, 'hello')
    await page.clock.runFor(3_000)
    await expect(page.getByRole('alert')).toContainText(unreachable)

    await page.getByRole('button', { name: 'Retry' }).click()
    await page.clock.runFor(30_000)
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Copy response' })).toBeVisible()
  })

  test('a dropped connection keeps what had arrived and frees the composer', async ({
    story,
    page,
  }) => {
    const root = await story.open('chat-components-conversation--connection-drops')
    await ask(page, 'hello')
    await page.clock.runFor(20_000)
    await expect(root).toContainText('Here is a straightforward way to think about it.')
    // Nothing after the drop: the closing summary carries the follow-ups.
    await expect(page.getByRole('list', { name: 'Suggested follow-ups' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Stop response' })).toHaveCount(0)
  })

  test('the wording around the thread is handed down from the Conversation', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-conversation--custom-wording')
    await expect(page.getByText('You stopped this reply')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copy answer' })).toBeAttached()
    await expect(page.getByRole('textbox', { name: `Message ${APP_NAME}` })).toHaveAttribute(
      'placeholder',
      'Ask about your contracts…',
    )
    await page.getByRole('button', { name: /^Suggested questions/ }).click()
    await expect(page.getByRole('dialog', { name: 'Popular questions' })).toBeVisible()
  })

  test('loading a past conversation shows placeholders, not the greeting', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-conversation--loading')
    await expect(page.getByRole('status')).toHaveText('Loading the conversation…')
    await expect(page.getByRole('heading', { name: /Good morning, Joe/ })).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Suggested for today' })).toHaveCount(0)
  })

  test('while it loads the composer takes a draft and holds the send', async ({ story, page }) => {
    await story.open('chat-components-conversation--loading')
    const box = page.getByRole('textbox', { name: `Message ${APP_NAME}` })
    await box.fill('is this the one with the invoices?')
    await box.press('Enter')
    await expect(box).toHaveValue('is this the one with the invoices?')
    await expect(page.getByRole('button', { name: 'Send message' })).toBeDisabled()
  })

  test('the placeholders give way to the messages when loading ends', async ({ story, page }) => {
    await page.clock.install()
    await story.open('chat-components-conversation--opens-a-past-conversation')
    await expect(
      page.getByRole('status').filter({ hasText: 'Loading the conversation…' }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copy response' })).toHaveCount(0)
    await page.clock.runFor(1_800)
    await expect(page.getByRole('button', { name: 'Copy response' })).toBeVisible()
    await expect(page.getByText('Loading the conversation…')).toHaveCount(0)
  })

  test('the placeholders are as wide as the thread the messages will fill', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-conversation--loading')
    const status = await page.getByRole('status').boundingBox()
    expect(status!.width).toBeGreaterThan(600)
    expect(status!.width).toBeLessThanOrEqual(768)
  })
})

test.describe('Conversation map', () => {
  const handle = (page: Page) => page.getByRole('button', { name: /Conversation map/ })
  // What the thread has scrolled to: the map should move it, and follow it.
  const top = (page: Page) =>
    page.evaluate(() => document.querySelector<HTMLElement>('.overflow-y-auto')!.scrollTop)

  test('the corner handle opens a miniature on hover, and a click keeps it open', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-conversation--map-hover-corner')
    await expect(handle(page)).toBeVisible()
    await expect(page.getByText('Click to keep open')).toHaveCount(0)
    await handle(page).hover()
    await expect(page.getByText('Click to keep open')).toBeVisible()
    await handle(page).click()
    await page.mouse.move(700, 400)
    await expect(handle(page)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Minimize the conversation map' })).toBeVisible()
  })

  test('a kept-open map slides the chat over instead of covering it', async ({ story, page }) => {
    await story.open('chat-components-conversation--map-hover-corner')
    const answer = page.getByRole('button', { name: 'Copy response' }).last()
    const before = (await answer.boundingBox())!
    await handle(page).click()
    await expect.poll(async () => (await answer.boundingBox())!.x).toBeLessThan(before.x - 40)
    await page.keyboard.press('Escape')
    await expect(handle(page)).toHaveAttribute('aria-pressed', 'false')
    await expect.poll(async () => (await answer.boundingBox())!.x).toBeCloseTo(before.x, 0)
  })

  test('pressing the miniature scrolls the chat to that point', async ({ story, page }) => {
    await story.open('chat-components-conversation--map-hover-corner')
    await handle(page).click()
    const before = await top(page)
    const page_ = page.getByRole('group', { name: 'Conversation map' }).last()
    const box = (await page_.boundingBox())!
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.2)
    await expect.poll(() => top(page)).toBeLessThan(before / 2)
  })

  test('the outline lists the questions, follows the thread, and jumps on click', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-conversation--map-outline')
    const outline = page.getByRole('complementary', { name: 'In this chat' })
    await expect(outline.getByRole('button')).toHaveCount(14 + 1)
    // Opens at the latest message, so the last question is the one being read.
    await expect(outline.locator('[aria-current="step"]')).toContainText('follow-up 2')
    await outline.getByRole('button').nth(1).click()
    await expect(outline.locator('[aria-current="step"]')).toContainText('What renews soon?')
  })

  test('outline connectors sit between markers with a gap at each end', async ({ story, page }) => {
    await story.open('chat-components-conversation--map-outline')
    const outline = page.getByRole('complementary', { name: 'In this chat' })
    const { markers, lines } = await outline.evaluate((panel) => {
      const measure = (selector: string) =>
        Array.from(panel.querySelectorAll(selector), (node) => {
          const { x, width, top, bottom } = node.getBoundingClientRect()
          return { center: x + width / 2, top, bottom }
        })
      return {
        markers: measure('li button > span[aria-hidden]'),
        lines: measure('li > span[aria-hidden]'),
      }
    })
    expect(markers.length).toBeGreaterThan(1)
    expect(lines).toHaveLength(markers.length - 1)
    for (const [i, line] of lines.entries()) {
      const above = markers[i]!
      const below = markers[i + 1]!
      expect(line.center).toBeCloseTo(above.center, 1)
      expect(line.center).toBeCloseTo(below.center, 1)
      expect(line.top).toBeGreaterThan(above.bottom)
      expect(line.top - above.bottom).toBeCloseTo(below.top - line.bottom, 1)
    }
  })

  test('the outline folds to a handle and comes back', async ({ story, page }) => {
    await story.open('chat-components-conversation--map-outline')
    await page.getByRole('button', { name: 'Minimize the outline' }).click()
    await expect(page.getByRole('complementary', { name: 'In this chat' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Show the outline' }).click()
    await expect(page.getByRole('complementary', { name: 'In this chat' })).toBeVisible()
  })

  test('the kept-open story starts with the map open and the chat made room for', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-conversation--map-hover-corner-kept-open')
    await expect(handle(page)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Minimize the conversation map' })).toBeVisible()
  })

  test('the folded outline sits where the hover corner handle does', async ({ story, page }) => {
    await story.open('chat-components-conversation--map-outline-folded')
    await expect(page.getByRole('complementary', { name: 'In this chat' })).toHaveCount(0)
    const folded = (await page.getByRole('button', { name: 'Show the outline' }).boundingBox())!
    await story.open('chat-components-conversation--map-hover-corner')
    const corner = (await handle(page).boundingBox())!
    expect(folded.x).toBeCloseTo(corner.x, 0)
    expect(folded.y).toBeCloseTo(corner.y, 0)
    expect(folded.width).toBeCloseTo(corner.width, 0)
  })

  test('the handle stays clear of a scrollbar that takes room', async ({ story, page }) => {
    await story.open('chat-components-conversation--map-with-classic-scrollbar')
    await expect(handle(page)).toBeVisible()
    const barStart = await page.evaluate(() => {
      const scroller = document.querySelector<HTMLElement>('.overflow-y-auto')!
      return scroller.getBoundingClientRect().right - (scroller.offsetWidth - scroller.clientWidth)
    })
    const box = (await handle(page).boundingBox())!
    expect(box.x + box.width).toBeLessThanOrEqual(barStart)
  })

  test('a phone gets no map', async ({ story, page }) => {
    await page.setViewportSize({ width: 600, height: 800 })
    await story.open('chat-components-conversation--map-outline')
    await expect(page.getByRole('complementary', { name: 'In this chat' })).toBeHidden()
  })
})

test.describe('Conversation, very long', () => {
  const question = (page: Page, n: number) =>
    page.locator('[data-message-id]').getByText(`Question ${n} of 300`, { exact: true })
  const scroller = (page: Page) => page.locator('div.overflow-y-auto:has([data-message-id])')
  const gapBelow = (page: Page) =>
    scroller(page).evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight)

  test('opens at the newest message with only part of the thread in the page', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-conversation--very-long')
    // The last answer is tall: its question can sit above the screen.
    const newest = page.locator('[data-message-id="600"]')
    await expect(newest).toBeInViewport()
    // Still there once everything on screen has been measured.
    await page.waitForTimeout(500)
    await expect(newest).toBeInViewport()
    expect(await gapBelow(page)).toBeLessThan(2)
    expect(await page.locator('[data-message-id]').count()).toBeLessThan(40)
  })

  test('scrolls smoothly up to the first message and back down', async ({ story, page }) => {
    await story.open('chat-components-conversation--very-long')
    await expect(question(page, 300)).toBeVisible()
    await scroller(page).hover()
    // Scrolling up, whatever stays on screen moves down by what was scrolled:
    // a measured message above must not throw the view somewhere else.
    for (let step = 0; step < 12; step++) {
      const anchor = await scroller(page).evaluate((el) => {
        const middle = el.getBoundingClientRect().top + el.clientHeight / 2
        const node = [...el.querySelectorAll('[data-message-id]')].find(
          (m) => m.getBoundingClientRect().bottom > middle,
        )!
        return { id: node.getAttribute('data-message-id'), top: node.getBoundingClientRect().top }
      })
      await page.mouse.wheel(0, -300)
      await expect
        .poll(async () => {
          const box = await page.locator(`[data-message-id="${anchor.id}"]`).boundingBox()
          return Math.abs(box!.y - anchor.top - 300)
        })
        .toBeLessThan(30)
    }
    await scroller(page).evaluate((el) => (el.scrollTop = 0))
    await expect(question(page, 1)).toBeVisible()
    await page.getByRole('button', { name: 'New messages' }).click()
    await expect(question(page, 300)).toBeVisible()
    await expect.poll(() => gapBelow(page)).toBeLessThan(2)
  })

  test('follows a streamed answer, and leaves a reader who scrolled up where they are', async ({
    story,
    page,
  }) => {
    await page.clock.install()
    await story.open('chat-components-conversation--very-long')
    await ask(page, 'hello')
    for (let i = 0; i < 6; i++) {
      await page.clock.runFor(500)
      await expect.poll(() => gapBelow(page)).toBeLessThan(2)
    }
    await scroller(page).hover()
    await page.mouse.wheel(0, -900)
    await expect.poll(() => gapBelow(page)).toBeGreaterThan(500)
    const top = await scroller(page).evaluate((el) => el.scrollTop)
    await page.clock.runFor(60_000)
    expect(Math.abs((await scroller(page).evaluate((el) => el.scrollTop)) - top)).toBeLessThan(2)
  })

  test('jumps from the outline to a message that was not in the page', async ({ story, page }) => {
    await story.open('chat-components-conversation--very-long')
    await expect(question(page, 300)).toBeVisible()
    await expect(question(page, 20)).toHaveCount(0)
    await page.getByRole('button', { name: /Question 20 of 300/ }).click()
    await expect
      .poll(async () => {
        const box = await question(page, 20).boundingBox()
        const view = await scroller(page).boundingBox()
        return box && view ? box.y - view.y : -1000
      })
      .toBeLessThan(120)
    await expect(question(page, 20)).toBeInViewport()
  })
})
