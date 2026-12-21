import { expect, test } from '../../../tests/story'

const open = (id: string) => `components-wizard--${id}`

test.describe('Wizard', () => {
  test('the steps run across the band, and the step sits under it with its heading', async ({
    story,
    page,
  }) => {
    await story.open(open('default'))
    const steps = page.getByRole('list', { name: 'Steps' })
    const [first, second] = [
      (await steps.getByRole('listitem').nth(0).boundingBox())!,
      (await steps.getByRole('listitem').nth(1).boundingBox())!,
    ]
    expect(second.x).toBeGreaterThan(first.x)
    expect(second.y).toBe(first.y)
    const heading = (await page.getByRole('heading', { name: 'Details' }).boundingBox())!
    expect(heading.y).toBeGreaterThan(first.y + first.height)
  })

  test('the vertical stepper runs down the side of a wide card', async ({ story, page }) => {
    await story.open(open('vertical'))
    const items = page.getByRole('list', { name: 'Steps' }).getByRole('listitem')
    const [first, second] = [
      (await items.nth(0).boundingBox())!,
      (await items.nth(1).boundingBox())!,
    ]
    expect(second.y).toBeGreaterThan(first.y)
    expect(second.x).toBe(first.x)
    const heading = (await page.getByRole('heading', { name: 'Details' }).boundingBox())!
    expect(heading.x).toBeGreaterThan(first.x + first.width)
  })

  test('on a phone the vertical stepper gives way to the strip', async ({ story, page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await story.open(open('vertical'))
    const items = page.getByRole('list', { name: 'Steps' }).getByRole('listitem')
    expect((await items.nth(1).boundingBox())!.y).toBe((await items.nth(0).boundingBox())!.y)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  })

  test('steps become buttons only once there is somewhere to go back to', async ({
    story,
    page,
  }) => {
    await story.open(open('clickable-steps'))
    const steps = page.getByRole('list', { name: 'Steps' })
    await expect(steps.getByRole('button')).toHaveCount(0)

    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Owner' })).toBeFocused()
    await expect(steps.getByRole('button')).toHaveCount(1)
    await expect(steps.getByText('Quarterly report')).toBeVisible()

    await steps.getByRole('button', { name: /Details/ }).click()
    await expect(page.getByRole('heading', { name: 'Details' })).toBeFocused()
    await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Quarterly report')
    // Owner was reached, so it can be picked again; Review was not.
    await expect(steps.getByRole('button')).toHaveCount(1)
  })

  test('Save progress keeps the draft and says so until it changes', async ({ story, page }) => {
    await story.open(open('save-progress'))
    const name = page.getByRole('textbox', { name: 'Name' })
    await name.fill('Half done')
    await page.getByRole('button', { name: 'Save progress' }).click()
    await expect(page.getByRole('button', { name: 'Saving…' })).toHaveAttribute('aria-busy', 'true')
    await expect(page.getByRole('status')).toHaveText('Progress saved')
    await expect(page.getByRole('heading', { name: 'Details' })).toBeVisible()
    await name.fill('Half done, and more')
    await expect(page.getByRole('status')).toBeEmpty()
  })

  test('when progress cannot be saved, the reason shows and the draft stays', async ({
    story,
    page,
  }) => {
    await story.open(open('save-progress-fails'))
    await page.getByRole('textbox', { name: 'Name' }).fill('Keep me')
    await page.getByRole('button', { name: 'Save progress' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'You are offline' })).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Keep me')
  })

  test('Back and Cancel are separate, and the actions stack on a phone with Next first', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await story.open(open('clickable-steps'))
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    const next = (await page.getByRole('button', { name: 'Next', exact: true }).boundingBox())!
    const back = (await page.getByRole('button', { name: 'Back' }).boundingBox())!
    const cancel = (await page.getByRole('button', { name: 'Cancel' }).boundingBox())!
    expect(next.y).toBe(back.y)
    expect(cancel.y).toBeGreaterThan(next.y)
    expect(next.height).toBeGreaterThanOrEqual(44)
  })

  test('every button in the footer is as tall as the rest, on each step', async ({
    story,
    page,
  }) => {
    await story.open(open('workspace-filled'))
    const heights = async () =>
      page
        .locator('footer button')
        .evaluateAll((buttons) => buttons.map((b) => b.getBoundingClientRect().height))
    for (const step of ['Data connectors', 'Templates', 'Review']) {
      expect(new Set(await heights()).size).toBe(1)
      await page.getByRole('button', { name: 'Next', exact: true }).click()
      await expect(page.getByRole('heading', { name: step })).toBeFocused()
    }
    expect(new Set(await heights()).size).toBe(1)
  })

  test('the steps keep their height when a step finishes and shows its summary', async ({
    story,
    page,
  }) => {
    await story.open(open('clickable-steps'))
    const strip = page.getByRole('list', { name: 'Steps' })
    const before = (await strip.boundingBox())!.height
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(strip.getByText('Quarterly report')).toBeVisible()
    expect((await strip.boundingBox())!.height).toBe(before)
  })

  test('the heading is a bar over the fields and the note sits under them, at every width', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await story.open(open('default'))
    const note = page.getByText('Records stay inside your tenant.')
    const fields = page.getByRole('textbox', { name: 'Name' })
    const heading = page.getByRole('heading', { name: 'Details' })
    const stacked = async () =>
      (await heading.boundingBox())!.y < (await fields.boundingBox())!.y &&
      (await note.boundingBox())!.y > (await fields.boundingBox())!.y
    expect(await stacked()).toBe(true)

    await page.setViewportSize({ width: 820, height: 900 })
    // The page reflows a frame after the resize, so poll rather than read once.
    await expect.poll(stacked).toBe(true)
  })

  test('sidePanel puts the heading and note in a column from xl, and they stack below it', async ({
    story,
    page,
  }) => {
    const beside = async () => {
      const note = page.getByText('Records stay inside your tenant.')
      const fields = page.getByRole('textbox', { name: 'Name' })
      const [n, f] = [(await note.boundingBox())!, (await fields.boundingBox())!]
      return n.x + n.width <= f.x
    }
    await page.setViewportSize({ width: 1280, height: 900 })
    await story.open(open('side-panel'))
    expect(await beside()).toBe(true)

    // 1100px is wide enough for a rail but not for xl, so the column gives way.
    await page.setViewportSize({ width: 1100, height: 900 })
    await expect.poll(beside).toBe(false)
  })

  test('on a full page two fields share a row; on a compact page the page narrows and they stack', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    const name = page.getByRole('textbox', { name: 'Workspace name' })
    const code = page.getByRole('textbox', { name: 'Code name' })
    const card = page.locator('form')

    await story.open(open('workspace-filled'))
    const [fullName, fullCode] = [(await name.boundingBox())!, (await code.boundingBox())!]
    expect(fullCode.y).toBe(fullName.y)
    expect(fullCode.x).toBeGreaterThan(fullName.x + fullName.width)
    const fullCard = (await card.boundingBox())!
    expect(fullCard.width).toBeGreaterThan(1000)

    await story.open(open('workspace-compact'))
    const [compactName, compactCode] = [(await name.boundingBox())!, (await code.boundingBox())!]
    expect(compactCode.y).toBeGreaterThan(compactName.y + compactName.height)
    expect(compactCode.x).toBe(compactName.x)
    const compactCard = (await card.boundingBox())!
    expect(compactCard.width).toBeLessThan(fullCard.width)
    expect(compactCard.width).toBeLessThanOrEqual(832)
    // The title and the steps narrow with the card, so they line up with its edge.
    const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!
    const steps = (await page.getByRole('list', { name: 'Steps' }).boundingBox())!
    expect(title.x).toBe(compactCard.x)
    expect(steps.x).toBe(compactCard.x)
    expect(steps.width).toBe(compactCard.width)
  })

  test('with no page band the steps are a band across the top of the card', async ({
    story,
    page,
  }) => {
    await story.open(open('on-its-own'))
    const card = page.locator('form')
    const steps = card.getByRole('list', { name: 'Steps' })
    const [cardBox, stepsBox] = [(await card.boundingBox())!, (await steps.boundingBox())!]
    expect(stepsBox.x).toBeGreaterThanOrEqual(cardBox.x)
    expect(stepsBox.y).toBeLessThan(cardBox.y + 120)
    const heading = (await page.getByRole('heading', { name: 'Details' }).boundingBox())!
    expect(heading.y).toBeGreaterThan(stepsBox.y + stepsBox.height)
    await expect(page.getByRole('banner')).toHaveCount(0)
  })

  test('a field with a pattern holds Next and Enter, marks itself, and lets go once it matches', async ({
    story,
    page,
  }) => {
    await story.open(open('pattern-holds-step'))
    const owner = page.getByRole('textbox', { name: 'Owner' })
    const next = page.getByRole('button', { name: 'Next', exact: true })
    const held = page.getByText('Fix what is marked below to continue.').first()

    await next.click()
    await expect(owner).toHaveAttribute('aria-invalid', 'true')
    await expect(owner).toBeFocused()
    await expect(held).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Details' })).toBeVisible()
    // The bar says what to do; the field says what is wrong with it.
    const why = page.getByText('Enter an email address, such as name@example.com.')
    await expect(why).toBeVisible()
    await expect(owner).toHaveAccessibleDescription(
      'Their work email, so the record can reach them. Enter an email address, such as name@example.com.',
    )

    // Enter in the field is held the same way, and the bar clears as the draft changes.
    await owner.fill('priya@')
    await expect(held).toHaveCount(0)
    await expect(why).toBeVisible()
    await owner.press('Enter')
    await expect(held).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Details' })).toBeVisible()

    await owner.fill('priya@example.com')
    await expect(owner).not.toHaveAttribute('aria-invalid', 'true')
    await expect(why).toHaveCount(0)
    await next.click()
    await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible()
  })

  test('a step left with a broken pattern is not carried past: the person is sent back to it', async ({
    story,
    page,
  }) => {
    await story.open(open('pattern-kept-across-steps'))
    const owner = page.getByRole('textbox', { name: 'Owner' })
    const steps = page.getByRole('list', { name: 'Steps' })
    const why = page.getByText('Enter an email address, such as name@example.com.')

    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Owner' })).toBeVisible()
    // Leaving backwards is free, and the field is not marked on the way out.
    await page.getByRole('button', { name: 'Back' }).click()
    await expect(page.getByRole('heading', { name: 'Details' })).toBeVisible()

    // Picking the last step from here would carry the bad value to Review, so it does not.
    await steps.getByRole('button', { name: /Review/ }).click()
    await expect(page.getByRole('heading', { name: 'Owner' })).toBeVisible()
    await expect(owner).toHaveAttribute('aria-invalid', 'true')
    await expect(owner).toBeFocused()
    await expect(why).toBeVisible()
    await expect(page.getByText('Fix what is marked below to continue.').first()).toBeVisible()

    await owner.fill('priya@example.com')
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible()
    await steps.getByRole('button', { name: /Details/ }).click()
    await steps.getByRole('button', { name: /Review/ }).click()
    await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible()
  })

  test('a broken field in a closed section opens it, and is marked and focused', async ({
    story,
    page,
  }) => {
    await story.open(open('pattern-in-closed-section'))
    const section = page.locator('details')
    const owner = page.getByRole('textbox', { name: 'Owner' })
    await expect(section).not.toHaveAttribute('open', '')
    await expect(owner).toBeHidden()

    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(section).toHaveAttribute('open', '')
    await expect(owner).toBeVisible()
    await expect(owner).toHaveAttribute('aria-invalid', 'true')
    await expect(owner).toBeFocused()
    await expect(page.getByText('Enter an email address, such as name@example.com.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Details' })).toBeVisible()
  })

  test('a broken field that is not drawn is not asked, so it cannot hold the step with nothing to fix', async ({
    story,
    page,
  }) => {
    await story.open(open('pattern-holds-step'))
    const owner = page.getByRole('textbox', { name: 'Owner' })
    // The page hides the field, as a section the person switched off would.
    await owner.evaluate((input) => {
      input.closest('div')?.style.setProperty('display', 'none')
    })
    await expect(owner).toBeHidden()

    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible()
  })

  test('an edit flow opens on the step it was sent to, with the steps before it done', async ({
    story,
    page,
  }) => {
    await story.open(open('starts-on-a-step'))
    const steps = page.getByRole('list', { name: 'Steps' })
    await expect(page.getByRole('heading', { name: 'Owner' })).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Owner' })).toHaveValue('Priya Raman')
    await expect(steps.getByRole('button', { name: /Details/ })).toBeEnabled()
    await expect(steps.getByRole('button', { name: /Review/ })).toHaveCount(0)

    await page.getByRole('button', { name: 'Back' }).click()
    await expect(page.getByRole('heading', { name: 'Details' })).toBeVisible()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible()
  })

  test('buttons outside the wizard move it, and the page is told where it is', async ({
    story,
    page,
  }) => {
    await story.open(open('jump-from-outside'))
    const where = page.getByRole('status').filter({ hasText: 'In view:' })
    await expect(where).toHaveText('In view: details')

    await page.getByRole('button', { name: 'Edit owner' }).click()
    await expect(page.getByRole('heading', { name: 'Owner' })).toBeFocused()
    await expect(where).toHaveText('In view: owner')
    await expect(page.getByRole('button', { name: 'Next', exact: true })).toHaveCount(0)
    await page.getByRole('textbox', { name: 'Owner' }).fill('Sam Lee')
    await page.getByRole('button', { name: 'Back to Review' }).click()
    await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible()
    await expect(where).toHaveText('In view: review')
    // The answer is read back on the review (the stepper's summary says it too, so look in the rows).
    await expect(page.locator('dd').getByText('Sam Lee')).toBeVisible()

    // A plain jump keeps Next as Next, from a step that has one.
    await page.getByRole('button', { name: 'Go to review' }).click()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible()
  })

  test('editing one section from the review comes back to the review', async ({ story, page }) => {
    await story.open(open('edit-a-section'))
    await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible()

    await page.getByRole('button', { name: 'Edit details' }).click()
    await page.getByRole('textbox', { name: 'Name' }).fill('Annual report')
    await page.getByRole('button', { name: 'Back to Review' }).click()
    await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible()
    await expect(page.locator('dd').getByText('Annual report')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Create record' })).toBeVisible()
  })

  test('a check that names fields marks them, and focus goes to the first', async ({
    story,
    page,
  }) => {
    await story.open(open('field-errors'))
    const name = page.getByRole('textbox', { name: 'Name' })
    const owner = page.getByRole('textbox', { name: 'Owner' })
    await page.getByRole('button', { name: 'Next', exact: true }).click()

    await expect(name).toHaveAttribute('aria-invalid', 'true')
    await expect(owner).toHaveAttribute('aria-invalid', 'true')
    await expect(name).toBeFocused()
    await expect(page.getByText('Enter a name.')).toBeVisible()
    await expect(page.getByText('Say who owns it.')).toBeVisible()
    await expect(page.getByText('Fix what is marked below to continue.').first()).toBeVisible()
    // The step stays where it is.
    await expect(page.getByRole('heading', { name: 'Details' })).toBeVisible()

    // The marks clear together as soon as the draft changes.
    await name.fill('Quarterly report')
    await expect(name).toHaveAttribute('aria-invalid', 'false')
    await expect(owner).toHaveAttribute('aria-invalid', 'false')
    await expect(page.getByText('Say who owns it.')).toHaveCount(0)
  })

  test('in the band the steps sit above the card, finished ones read differently, and a failed save turns the step red', async ({
    story,
    page,
  }) => {
    await story.open(open('submit-fails'))
    const steps = page.getByRole('list', { name: 'Steps' })
    const card = page.locator('form')
    expect(
      (await steps.boundingBox())!.y + (await steps.boundingBox())!.height,
    ).toBeLessThanOrEqual((await card.boundingBox())!.y)
    await expect(card.getByRole('list', { name: 'Steps' })).toHaveCount(0)

    const colours = async () =>
      steps
        .getByRole('listitem')
        .evaluateAll((items) =>
          items.map(
            (item) => getComputedStyle(item.querySelector('span[aria-hidden]')!).backgroundColor,
          ),
        )
    const before = await colours()
    // Details is in view, the other two are still to come.
    expect(before[1]).toBe(before[2])
    expect(before[0]).not.toBe(before[1])

    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    const moved = await colours()
    // Details and Owner are finished and share a colour; Review, in view, has its own.
    expect(moved[0]).toBe(moved[1])
    expect(moved[2]).not.toBe(moved[0])

    await page.getByRole('button', { name: 'Create record' }).click()
    await expect(page.getByRole('alert')).toContainText('already exists')
    await expect(steps.getByRole('listitem').nth(2)).toContainText('Needs attention')
    const failed = await colours()
    expect(failed[2]).not.toBe(moved[2])
    expect(failed[2]).not.toBe(failed[0])
    expect(failed[0]).toBe(moved[0])
  })

  test('a notice can be closed and stays closed; one marked dismissible false has no close button', async ({
    story,
    page,
  }) => {
    await story.open(open('closable-notices'))
    const closeButtons = page.getByRole('button', { name: 'Dismiss notice' })
    // Names are public, That name is very short; the third cannot be closed.
    await expect(closeButtons).toHaveCount(2)
    await expect(page.getByText('A record cannot be renamed once it is created')).toBeVisible()

    await page
      .getByRole('status')
      .filter({ hasText: 'That name is very short' })
      .getByRole('button', { name: 'Dismiss notice' })
      .click()
    await expect(page.getByText('That name is very short')).toHaveCount(0)
    await expect(closeButtons).toHaveCount(1)
    await expect(page.getByRole('heading', { name: 'Details' })).toBeFocused()

    // Going on and coming back does not bring it back.
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('button', { name: 'Back' }).click()
    await expect(page.getByText('That name is very short')).toHaveCount(0)
  })

  test('on a phone the band keeps the bars and says which step in one line', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await story.open(open('default'))
    await expect(page.getByText('Step 1 of 3')).toBeVisible()
    const items = page.getByRole('list', { name: 'Steps' }).getByRole('listitem')
    await expect(items).toHaveCount(3)
    expect((await items.nth(1).boundingBox())!.y).toBe((await items.nth(0).boundingBox())!.y)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  })

  test('a workspace: checks hold the step, an empty page offers a way forward, a warning does not block', async ({
    story,
    page,
  }) => {
    await story.open(open('workspace'))
    const next = page.getByRole('button', { name: 'Next', exact: true })

    // Nothing entered: the error sits above the fields and the step stays.
    await next.click()
    const nameField = page.getByRole('textbox', { name: 'Workspace name' })
    await expect(page.getByRole('alert').first()).toHaveText(
      'Fix what is marked below to continue.',
    )
    await expect(nameField).toHaveAttribute('aria-invalid', 'true')
    await expect(nameField).toBeFocused()
    await expect(page.getByRole('alert').filter({ hasText: 'Name the workspace' })).toBeVisible()
    await nameField.fill('Orion support')
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(nameField).toHaveAttribute('aria-invalid', 'false')
    await page.getByRole('textbox', { name: 'Code name' }).fill('orion')
    await expect(page.getByRole('textbox', { name: 'Code name' })).toHaveValue('ORION')
    await next.click()

    // No connectors yet: the step says so and offers the next move.
    await expect(page.getByRole('heading', { name: 'Data connectors' })).toBeFocused()
    await expect(page.getByText('No data connectors yet')).toBeVisible()
    await page.getByRole('button', { name: 'Add connector' }).click()
    await next.click()
    await expect(page.getByRole('alert')).toContainText('Name every connector')
    await page.getByRole('textbox', { name: 'Connector name' }).fill('Orders API')
    await next.click()

    // Nothing chosen: a blocking error. Choosing a template that wants a connector
    // type the draft lacks: a warning that does not block.
    await expect(page.getByRole('heading', { name: 'Templates' })).toBeFocused()
    await next.click()
    await expect(page.getByRole('alert')).toHaveText('Choose at least one template to continue.')
    await page.getByRole('checkbox', { name: /Engineering runbooks/ }).check()
    await expect(
      page.getByText('Engineering runbooks reads from a Webhook connector'),
    ).toBeVisible()
    await next.click()

    // The review reads it all back, with the secret-free configuration one click away.
    await expect(page.getByRole('heading', { name: 'Review' })).toBeFocused()
    await expect(page.getByText('Orders API')).toBeVisible()
    await expect(page.getByText('REST API · 3 settings')).toBeVisible()
    await expect(
      page.getByText('Engineering runbooks reads from a Webhook connector'),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Edit data connectors' }).click()
    await expect(page.getByRole('heading', { name: 'Data connectors' })).toBeFocused()
    // Edit is one trip: Next comes back to the review, not on to the step after.
    await page.getByRole('button', { name: 'Back to Review' }).click()
    await expect(page.getByRole('heading', { name: 'Review' })).toBeFocused()
  })

  test('while the workspace is created the button is busy and the rest are held; a failure frees them', async ({
    story,
    page,
  }) => {
    await story.open(open('workspace-code-taken'))
    const next = page.getByRole('button', { name: 'Next', exact: true })
    for (let step = 0; step < 3; step++) await next.click()
    await page.getByRole('button', { name: 'Create workspace' }).click()

    const busy = page.getByRole('button', { name: 'Creating…' })
    await expect(busy).toHaveAttribute('aria-busy', 'true')
    await expect(busy).toHaveAttribute('aria-disabled', 'true')
    for (const name of ['Cancel', 'Save progress', 'Back']) {
      await expect(page.getByRole('button', { name })).toBeDisabled()
    }
    await expect(page.getByRole('textbox')).toHaveCount(0)

    await expect(page.getByRole('alert')).toContainText('The code name ORION is already taken')
    await expect(page.getByRole('button', { name: 'Create workspace' })).toBeEnabled()
    await expect(page.getByRole('button', { name: 'Back' })).toBeEnabled()
  })
})
