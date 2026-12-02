// Writes the unit tests' coverage as a Markdown table, for the CI job summary:
//
//   node scripts/coverage-summary.mjs >> "$GITHUB_STEP_SUMMARY"
//
// It reads `coverage/coverage-summary.json`, which `npm run test:coverage`
// writes (vitest.config.ts). Prints nothing when the file is missing, as it is
// after a run that failed before it got that far.
import { existsSync, readFileSync } from 'node:fs'

const file = process.argv[2] ?? 'coverage/coverage-summary.json'
if (!existsSync(file)) process.exit(0)

const { total } = JSON.parse(readFileSync(file, 'utf8'))
const rows = ['lines', 'statements', 'functions', 'branches'].map((kind) => {
  const { covered, total: all, pct } = total[kind]
  return `| ${kind[0].toUpperCase()}${kind.slice(1)} | ${pct}% | ${covered} of ${all} |`
})

console.log(
  [
    '## Unit test coverage',
    '',
    '| Metric | Share | Covered |',
    '| --- | ---: | ---: |',
    ...rows,
    '',
    'The full report, with each file, is in the `coverage` artifact of this run.',
  ].join('\n'),
)
