// @vitest-environment node
//
// Every component story shows the code an app would write to draw it
// (.storybook/usage-code). This builds that code for all of them and holds it
// to what "the code you need" means: it names the package, leans on nothing
// that is not shown, and type-checks.
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import ts from 'typescript'
import { createServer } from 'vite'
import { describe, expect, it } from 'vitest'
import { createGenerator, type Usage } from '../.storybook/usage-code/generate'
import { tidy, usageCode } from '../.storybook/usage-code/plugin'

const root = path.resolve(import.meta.dirname, '..')
const generator = createGenerator(root)
const results = generator.storyFiles().map((file) => ({
  file: path.relative(root, file),
  ...generator.generate(file),
}))
const snippets = await Promise.all(
  results.flatMap(({ file, stories }) =>
    Object.entries(stories).map(async ([story, usage]: [string, Usage]) => ({
      id: `${file} › ${story}`,
      usage,
      // Formatting also fails on a snippet that does not parse.
      code: await tidy(usage.kind === 'code' ? usage.code : usage.imports),
    })),
  ),
)

// `USAGE_OUT=<folder> npx vitest run tests/usage-code.test.ts` to read them.
const out = process.env.USAGE_OUT
if (out) {
  mkdirSync(out, { recursive: true })
  for (const { id, code } of snippets) {
    const name = id
      .replace(/^src\//, '')
      .replace('.stories.tsx › ', '--')
      .replaceAll('/', '_')
    writeFileSync(path.join(out, `${name}.tsx`), code)
  }
}

/** The compiler's complaints about every snippet, each read as a file of the package. */
function typeErrors(): string[] {
  const folder = path.join(root, '.usage-check')
  const files = new Map(snippets.map((s, i) => [path.join(folder, `${i}.tsx`), s]))
  const config = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile)
  const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, root)
  const settings = { ...options, noEmit: true, noUnusedLocals: false, noUnusedParameters: false }
  const host = ts.createCompilerHost(settings)
  const { fileExists, readFile, directoryExists } = host
  host.fileExists = (f) => files.has(f) || fileExists.call(host, f)
  // `export {}` keeps an imports-only snippet a module of its own.
  host.readFile = (f) =>
    files.has(f) ? `${files.get(f)!.code}\nexport {}\n` : readFile.call(host, f)
  host.directoryExists = (f) => f === folder || Boolean(directoryExists?.call(host, f))
  const program = ts.createProgram({
    rootNames: [...files.keys(), path.join(root, 'node_modules/vite/client.d.ts')],
    options: settings,
    host,
  })
  return [...files].flatMap(([file, snippet]) => {
    const source = program.getSourceFile(file)!
    return [
      ...program.getSyntacticDiagnostics(source),
      ...program.getSemanticDiagnostics(source),
    ].map((d) => {
      const { line } = source.getLineAndCharacterOfPosition(d.start ?? 0)
      const message = ts.flattenDiagnosticMessageText(d.messageText, ' ')
      return `${snippet.id} (line ${line + 1}): ${message}`
    })
  })
}

describe('the code a component story shows', () => {
  it('loads interactive stories with React development refresh enabled', async () => {
    const server = await createServer({
      root,
      configFile: false,
      plugins: [usageCode(root), react()],
      server: { middlewareMode: true, watch: null },
      optimizeDeps: { noDiscovery: true, include: [] },
    })
    try {
      const result = await server.transformRequest('/src/primitives/toast/toast.stories.tsx')
      expect(result).not.toBeNull()
      // Parse the final development module, including the refresh imports that
      // the React plugin appends after the generated usage examples.
      await expect(tidy(result!.code)).resolves.toContain('RefreshRuntime')
    } finally {
      await server.close()
    }
  })

  it('is built for every component', () => {
    expect(results.length).toBeGreaterThan(100)
    expect(results.filter((r) => Object.keys(r.stories).length === 0).map((r) => r.file)).toEqual(
      [],
    )
  })

  it('can be written for every story', () => {
    expect(results.flatMap((r) => r.problems.map((p) => `${r.file}: ${p}`))).toEqual([])
  })

  it('never copies library code that should be importable', () => {
    expect([...new Set(results.flatMap((r) => r.unexported))].sort()).toEqual([])
  })

  it('names the package, never a path inside it or Storybook', () => {
    const bad = snippets.filter((s) => /from '(\.|storybook|@storybook)|\bargs\.\.\./.test(s.code))
    expect(bad.map((s) => s.id)).toEqual([])
  })

  it('type-checks against the package', { timeout: 120_000 }, () => {
    expect(typeErrors()).toEqual([])
  })
})
