import { copyFile, glob, mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import pkg from '../package.json' with { type: 'json' }

for await (const file of glob(['src/**/*.css', 'brand/*.css', 'brand/head.html', 'README.md'])) {
  const destination = `dist/${file}`
  await mkdir(dirname(destination), { recursive: true })
  await copyFile(file, destination)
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
