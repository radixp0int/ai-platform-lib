import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter'

// Turns what tests/a11y.scan.ts finds into one report: counts by mode and by
// rule, then the stories with problems. It is written to `a11y-report/`, printed
// and, on CI, added to the job summary.

export type Finding = { rule: string; help: string; elements: number }

export type Scan = {
  mode: 'light' | 'dark'
  id: string
  title: string
  name: string
  violations: Finding[]
}

const count = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`

export function summarize(scans: Scan[], missed: string[]): string {
  const modes = (['light', 'dark'] as const).filter((mode) => scans.some((s) => s.mode === mode))
  const heading = modes.map((mode) => mode[0].toUpperCase() + mode.slice(1))
  const row = (cells: (string | number)[]) => `| ${cells.join(' | ')} |`
  const table = (first: string[], rest: string[][]) => [
    row(first),
    row(first.map((_, i) => (i ? '---:' : '---'))),
    ...rest.map(row),
  ]

  const lines = [
    '## Accessibility report',
    '',
    'WCAG 2.0 and 2.1, levels A and AA, as Storybook’s Accessibility panel checks them.',
    'Findings are reported here and do not fail the run.',
    '',
    ...table(
      ['Mode', 'Stories checked', 'No problems found'],
      modes.map((mode, i) => {
        const of = scans.filter((s) => s.mode === mode)
        return [heading[i], `${of.length}`, `${of.filter((s) => !s.violations.length).length}`]
      }),
    ),
  ]

  const rules = new Map<string, string>()
  for (const { violations } of scans) for (const v of violations) rules.set(v.rule, v.help)
  if (rules.size) {
    const cells = [...rules].map(([rule, help]) => {
      const found = modes.map((mode) => {
        const hits = scans
          .filter((s) => s.mode === mode)
          .flatMap((s) => s.violations.filter((v) => v.rule === rule))
        const elements = hits.reduce((sum, v) => sum + v.elements, 0)
        return { stories: hits.length, elements }
      })
      return { total: found.reduce((sum, f) => sum + f.stories, 0), rule, help, found }
    })
    cells.sort((a, b) => b.total - a.total || a.rule.localeCompare(b.rule))
    lines.push(
      '',
      ...table(
        ['Rule', ...heading],
        cells.map(({ rule, help, found }) => [
          `\`${rule}\`: ${help.replaceAll('<', '&lt;').replaceAll('|', '\\|')}`,
          ...found.map((f) =>
            f.stories
              ? `${f.stories === 1 ? '1 story' : `${f.stories} stories`}, ${count(f.elements, 'element')}`
              : '0',
          ),
        ]),
      ),
    )
  }

  // One line a story, with the modes and rules it failed in.
  const stories = new Map<string, { modes: Set<string>; rules: Set<string> }>()
  for (const scan of scans) {
    if (!scan.violations.length) continue
    const key = `${scan.title} › ${scan.name}`
    const story = stories.get(key) ?? { modes: new Set(), rules: new Set() }
    story.modes.add(scan.mode)
    for (const v of scan.violations) story.rules.add(v.rule)
    stories.set(key, story)
  }
  if (stories.size) {
    lines.push('', `<details><summary>Stories with problems (${stories.size})</summary>`, '')
    for (const [key, story] of [...stories].sort(([a], [b]) => a.localeCompare(b)))
      lines.push(
        `- ${key} (${[...story.modes].sort().reverse().join(', ')}): ${[...story.rules].sort().join(', ')}`,
      )
    lines.push('', '</details>')
  }

  if (missed.length) {
    lines.push('', `**Not checked (${missed.length}):**`, '', ...missed.map((m) => `- ${m}`))
  }
  return `${lines.join('\n')}\n`
}

export default class A11yReporter implements Reporter {
  private scans = new Map<string, Scan>()
  private missed = new Map<string, string>()

  // A retry comes through here again and replaces what its first try left.
  onTestEnd(test: TestCase, result: TestResult) {
    const body = result.attachments.find((a) => a.name === 'a11y')?.body
    if (body) {
      this.scans.set(test.id, JSON.parse(body.toString()) as Scan)
      this.missed.delete(test.id)
    } else if (result.status !== 'skipped') {
      const why = result.error?.message?.split('\n')[0] ?? result.status
      this.missed.set(test.id, `${test.parent.project()?.name}: ${test.title}: ${why}`)
    }
  }

  onEnd() {
    const scans = [...this.scans.values()].sort(
      (a, b) => a.id.localeCompare(b.id) || a.mode.localeCompare(b.mode),
    )
    const summary = summarize(scans, [...this.missed.values()])
    const folder = path.resolve('a11y-report')
    mkdirSync(folder, { recursive: true })
    writeFileSync(path.join(folder, 'summary.md'), summary)
    writeFileSync(
      path.join(folder, 'findings.json'),
      JSON.stringify(
        scans.filter((s) => s.violations.length),
        null,
        2,
      ),
    )
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary)
    // The list of stories is long; the console gets the tables above it.
    console.log(`\n${summary.split('<details>')[0].trimEnd()}\n\nFull report: a11y-report/`)
  }
}
