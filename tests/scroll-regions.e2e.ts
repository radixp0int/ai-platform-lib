import { expect, test } from './story'

// A box that scrolls and holds nothing to Tab to is out of a keyboard's reach
// unless it takes a stop itself. Only a browser lays a page out, so only here
// can it be told which boxes overflow.

/** Stories with such a box: the component that draws it, and the name it stops under. */
const STOPS: [string, string | RegExp][] = [
  ['components-chartblock--invalid', /./],
  ['components-sourcefigure--failed', /./],
  ['components-codeeditor--disabled', /./],
  ['components-side-dialog--scrolling-body', /./],
  ['components-panel--with-pinned-footer', 'Details'],
  ['components-sidetabs--panel-with-pinned-footer', 'Details'],
  ['primitives-scrolltobottombutton--with-stick-to-bottom', 'Stream'],
  ['workflows-components-run-log--unattributed-lines', 'Run log'],
  ['workflows-components-step-detail--deciding', /./],
  ['workflows-components-step-inspector--default', /./],
  ['workflows-components-workflow-shape--narrow', /shape$/],
]

for (const [id, name] of STOPS) {
  test(`${id} scrolls from the keyboard`, async ({ story, page }) => {
    await story.open(id)
    const box = page.getByRole('group', { name }).and(page.locator('[tabindex="0"]'))
    await expect(box).toHaveCount(1)
    await box.focus()
    await expect(box).toBeFocused()
  })
}

test('a wide table in an article takes a stop of its own', async ({ story, page }) => {
  await story.open('components-articlepreview--zoomed')
  await expect(page.getByRole('table').first()).toHaveAttribute('tabindex', '0')
})
