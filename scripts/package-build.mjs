import { copyFile, glob, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import pkg from '../package.json' with { type: 'json' }

for await (const file of glob([
  'src/**/*.css',
  'brand/*.css',
  'brand/head.html',
  'README.md',
  'llms.txt',
])) {
  const destination = `dist/${file}`
  await mkdir(dirname(destination), { recursive: true })
  await copyFile(file, destination)
}

// Vite's dependency optimizer cannot load the source's `?url` worker import from
// an installed package (on Windows `?` is not even a legal file name). Ship the
// worker beside its module and point at it with a relative URL, which the
// optimizer and the production build both understand.
const pdfDocument = 'dist/src/components/document-preview/pdf-document'
await copyFile(
  fileURLToPath(import.meta.resolve('pdfjs-dist/build/pdf.worker.min.mjs')),
  `${pdfDocument}/pdf.worker.min.mjs`,
)
await writeFile(
  `${pdfDocument}/worker-url.js`,
  "export default new URL('./pdf.worker.min.mjs', import.meta.url).href\n",
)

// A query on an import only means something to the bundler that wrote it.
for await (const file of glob('dist/src/**/*.js', { exclude: ['**/*.min.mjs'] })) {
  const query = (await readFile(file, 'utf8')).match(
    /^(?:import|export)\b.*["'][^"'\n]*\?[^"'\n]*["'];?$/m,
  )
  if (query) throw new Error(`${file} publishes an import with a query: ${query[0]}`)
}

const exports = Object.fromEntries(
  Object.entries(pkg.exports).map(([subpath, source]) => [
    subpath,
    source.endsWith('.ts')
      ? { types: source.replace(/\.ts$/, '.d.ts'), default: source.replace(/\.ts$/, '.js') }
      : source,
  ]),
)

const manifest = {
  name: pkg.name,
  version: pkg.version,
  description: pkg.description,
  private: pkg.private,
  type: pkg.type,
  sideEffects: pkg.sideEffects,
  exports,
  dependencies: pkg.dependencies,
  peerDependencies: pkg.peerDependencies,
}
await writeFile('dist/package.json', JSON.stringify(manifest, null, 2) + '\n')
