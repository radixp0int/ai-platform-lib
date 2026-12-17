import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import pkg from './package.json' with { type: 'json' }

const dependencies = Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies })
const entry = Object.fromEntries(
  Object.values(pkg.exports)
    .filter((source) => source.endsWith('.ts'))
    .map((source) => [source.slice('./src/'.length, -'.ts'.length), source]),
)

export default defineConfig({
  publicDir: false,
  build: {
    lib: { entry, formats: ['es'] },
    minify: false,
    reportCompressedSize: false,
    rolldownOptions: {
      external: (id) => dependencies.some((dep) => id === dep || id.startsWith(`${dep}/`)),
      output: {
        // Keep the source module boundaries so a host can tree-shake a barrel
        // import and split features across its own routes.
        preserveModules: true,
        preserveModulesRoot: fileURLToPath(new URL('./src', import.meta.url)),
        entryFileNames: 'src/[name].js',
      },
    },
  },
})
