import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Unit tests: a component or a function on its own, in jsdom, with no Storybook
// and no browser. They sit beside the module as `<name>.test.tsx`.
//
// The browser tests are Playwright's and are named `<name>.e2e.ts`
// (playwright.config.ts). Vitest's default pattern would also claim `*.spec.*`
// and anything under `tests/`, so the pattern here is spelled out: the two
// runners must never pick up each other's files.
export default defineConfig({
  // Only the React plugin. Tailwind is left out on purpose: jsdom lays nothing
  // out, so a unit test asserts roles, names and calls, never how it looks.
  plugins: [react()],
  test: {
    environment: 'jsdom',
    // Storybook/Vite integration tests can take longer on shared CI runners.
    testTimeout: 30_000,
    // `tests/*.test.ts` holds the checks that are about the library as a whole.
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/unit-setup.ts'],
    // Stylesheets a module imports resolve to nothing rather than being parsed.
    css: false,
    restoreMocks: true,
    // `npm run test:coverage`, and what CI runs. It reports what the unit
    // tests reach. The stories, browser tests and sample data are not code the
    // tests are meant to cover, so they stay out of the total.
    coverage: {
      // The target is 85% of each total. These are the floor on the way there:
      // CI fails when a total drops under its number, so coverage only goes up.
      // `autoUpdate` raises a number, rounded down, whenever a run reaches past
      // it, so commit the change this file picks up after you add tests. Keep
      // the thresholds literal numbers, or it cannot find them to rewrite.
      thresholds: {
        lines: 96,
        statements: 95,
        functions: 94,
        branches: 91,
        autoUpdate: (reached) => Math.floor(reached),
      },
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.stories.tsx',
        'src/**/*.e2e.ts',
        'src/**/*.test.{ts,tsx}',
        'src/**/*.d.ts',
        // Story-only parents that show how a component is used, and the data and
        // checks behind them; not shipped code.
        'src/**/*.example.{ts,tsx}',
        // Sample data for stories and the demo.
        'src/**/fixtures/**',
        'src/**/*.fixtures.{ts,tsx}',
        // Demo recipes have targeted unit and browser tests, but are not shipped
        // library code and do not contribute to these coverage thresholds.
        'src/recipes/**',
      ],
      reporter: ['text-summary', 'json-summary', 'lcov', 'html'],
      reportsDirectory: 'coverage',
    },
  },
})
