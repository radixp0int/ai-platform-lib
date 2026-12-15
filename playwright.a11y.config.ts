import { defineConfig, devices } from '@playwright/test'
import base from './playwright.config'

// The accessibility report (`npm run test:a11y`): every story of the built
// Storybook, in light and dark. It has its own config so that the browser tests
// do not run it, and it does not run them. Build first, as for those. One mode
// alone: `npm run test:a11y -- --project=dark`.
const use = { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } }

export default defineConfig({
  ...base,
  testMatch: 'tests/a11y.scan.ts',
  outputDir: 'test-results/a11y',
  // A second try for a story that did not load. Findings never fail a test.
  retries: 1,
  // A private repository's runner has two cores, and Playwright would use one.
  workers: process.env.CI ? 2 : undefined,
  reporter: [['dot'], ['./tests/a11y-reporter.ts']],
  use: { ...base.use, trace: 'off' },
  projects: [
    { name: 'light', use },
    { name: 'dark', use },
  ],
})
