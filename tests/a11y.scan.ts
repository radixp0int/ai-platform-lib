import type { Scan } from './a11y-reporter'
import { builtEntries } from './built-storybook'
import { expect, test } from './story'

// The accessibility report (`npm run test:a11y`). Every story is opened in light
// and in dark mode, and what Storybook's own Accessibility panel finds there is
// handed to tests/a11y-reporter.ts. A finding never fails a test: this only
// counts them. A story that could not be checked does.

/** The rules that are counted: WCAG 2.0 and 2.1, levels A and AA. */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

type Violation = { id: string; help: string; tags: string[]; nodes: unknown[] }

/** The parts of Storybook's preview page this reads. */
type Preview = {
  __STORYBOOK_PREVIEW__?: { currentRender?: { phase?: string } }
  __STORYBOOK_ADDONS_CHANNEL__: {
    last: (
      event: 'storyFinished',
    ) => [{ reporters: { type: string; result: { violations?: Violation[]; error?: unknown } }[] }]
  }
}

for (const entry of builtEntries('story')) {
  test(`${entry.title} › ${entry.name}`, async ({ story, page }, testInfo) => {
    const mode = testInfo.project.name as Scan['mode']
    await story.open(entry.id, { mode })

    // The panel's check runs after the story and its play function, and comes
    // with the event that says the story has finished.
    const handle = await page.waitForFunction((wcag) => {
      const preview = window as unknown as Preview
      if (preview.__STORYBOOK_PREVIEW__?.currentRender?.phase !== 'finished') return null
      const [{ reporters }] = preview.__STORYBOOK_ADDONS_CHANNEL__.last('storyFinished')
      const result = reporters.find((report) => report.type === 'a11y')?.result
      if (!result?.violations) return { error: String(result?.error ?? 'no report') }
      return {
        violations: result.violations
          .filter((violation) => violation.tags.some((tag) => wcag.includes(tag)))
          .map(({ id, help, nodes }) => ({ rule: id, help, elements: nodes.length })),
      }
    }, WCAG)
    const { violations, error } = (await handle.jsonValue())!
    expect(error, 'Storybook’s accessibility check ran').toBeUndefined()

    const scan: Scan = {
      mode,
      id: entry.id,
      title: entry.title,
      name: entry.name,
      violations: violations!,
    }
    await testInfo.attach('a11y', { body: JSON.stringify(scan), contentType: 'application/json' })
  })
}
