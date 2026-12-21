import { expect, test } from '../../../tests/story'

test.describe('Field', () => {
  test('clicking the label focuses its control', async ({ story, page }) => {
    await story.open('primitives-field--with-description')
    await page.getByText('Project name', { exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Project name' })).toBeFocused()
  })

  test('the description describes the control', async ({ story, page }) => {
    await story.open('primitives-field--with-description')
    await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveAccessibleDescription(
      'Used in the workspace navigation and audit log.',
    )
  })

  test('an error marks the control invalid and is announced', async ({ story, page }) => {
    await story.open('primitives-field--with-error')
    const input = page.getByRole('textbox', { name: 'API key' })
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByRole('alert')).toHaveText('Use a key beginning with sk-.')
    await expect(input).toHaveAccessibleDescription(/Use a key beginning with sk-/)
  })

  test('a counted field shows how much of its limit is used, and the browser holds the limit', async ({
    story,
    page,
  }) => {
    await story.open('primitives-field--character-count')
    const code = page.getByRole('textbox', { name: 'Code name' })
    await expect(page.getByText('5 / 8', { exact: true })).toBeVisible()
    await code.fill('')
    await code.pressSequentially('abcdefghij')
    await expect(code).toHaveValue('abcdefgh')
    await expect(page.getByText('8 / 8', { exact: true })).toBeVisible()
    await expect(code).toHaveAccessibleDescription(/Letters and digits\./)
  })

  test('the figure goes with the notes, not between the field and them', async ({
    story,
    page,
  }) => {
    await story.open('primitives-field--character-count')
    const note = await page.getByText('Shown on your profile.').boundingBox()
    const figure = await page.getByText('29 / 80', { exact: true }).boundingBox()
    // One line: the figure sits at the end of the notes' own row, centred on the same line.
    const middle = (box: { y: number; height: number }) => box.y + box.height / 2
    expect(Math.abs(middle(note!) - middle(figure!))).toBeLessThan(2)
    expect(figure!.x).toBeGreaterThan(note!.x + note!.width)
  })

  test('the "i" explains the field on keyboard focus without joining its label', async ({
    story,
    page,
  }) => {
    await story.open('primitives-field--optional-and-info')
    await expect(page.getByRole('textbox', { name: 'Temperature', exact: true })).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: /About temperature/ })).toBeFocused()
    await expect(page.getByRole('tooltip')).toHaveText('Lower is steadier; higher is more varied.')
  })

  test('a whole form can be walked with Tab, in order', async ({ story, page }) => {
    await story.open('primitives-field--form-composition')
    await page.getByRole('textbox', { name: 'Project name' }).focus()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('textbox', { name: 'Instructions' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('combobox', { name: 'Region' })).toBeFocused()
  })

  test('a control that breaks its pattern is marked once left, and the field says why', async ({
    story,
    page,
  }) => {
    await story.open('primitives-field--pattern')
    const code = page.getByLabel('Region code')
    const tags = page.getByLabel('Tags')
    const contact = page.getByLabel('Contact')
    // The story's play step has visited each control and left it.
    await expect(code).toHaveAttribute('aria-invalid', 'true')
    await expect(tags).toHaveAttribute('aria-invalid', 'true')
    await expect(contact).not.toHaveAttribute('aria-invalid', 'true')
    // Each marked field says what is wrong, after its own description, and the matching one says nothing.
    const codeWhy = page.getByText('Use three capital letters, such as USA.')
    const tagsWhy = page.getByText('Use lower-case words, one space apart.')
    await expect(codeWhy).toBeVisible()
    await expect(tagsWhy).toBeVisible()
    await expect(page.getByText(/Enter an email address/)).toHaveCount(0)
    await expect(code).toHaveAccessibleDescription(
      'Three letters, as on the shipping label. Use three capital letters, such as USA.',
    )

    await code.fill('USA')
    await tags.fill('one two')
    await expect(code).not.toHaveAttribute('aria-invalid', 'true')
    await expect(tags).not.toHaveAttribute('aria-invalid', 'true')
    await expect(codeWhy).toHaveCount(0)
    await expect(tagsWhy).toHaveCount(0)
    await expect(code).toHaveAccessibleDescription('Three letters, as on the shipping label.')
  })
})
