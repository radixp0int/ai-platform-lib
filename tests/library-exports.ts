// What the three entry points export, read with the compiler, for the tests
// that hold rules about the public API.
import path from 'node:path'
import ts from 'typescript'

export const root = path.resolve(import.meta.dirname, '..')

const ENTRIES = ['src/index.ts', 'src/chat/index.ts', 'src/workflows/index.ts']

export function libraryExports() {
  const config = ts.readConfigFile(path.join(root, 'tsconfig.lib.json'), (file) =>
    ts.sys.readFile(file),
  )
  const { fileNames, options } = ts.parseJsonConfigFileContent(config.config, ts.sys, root)
  const program = ts.createProgram(fileNames, options)
  const checker = program.getTypeChecker()
  const deprecated = (symbol: ts.Symbol) =>
    symbol.getJsDocTags(checker).some((tag) => tag.name === 'deprecated')

  const values = ENTRIES.flatMap((entry) => {
    const module = checker.getSymbolAtLocation(program.getSourceFile(path.join(root, entry))!)!
    return checker.getExportsOfModule(module).flatMap((exported) => {
      const symbol =
        exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported
      const declaration = symbol.declarations?.[0]
      if (!declaration || !(symbol.flags & ts.SymbolFlags.Value)) return []
      const name = exported.getName()
      // A component is named in PascalCase: not `toast`, not `SERIES_COLORS`.
      const component = /^[A-Z]+[a-z]/.test(name)
        ? checker.getTypeOfSymbolAtLocation(symbol, declaration).getCallSignatures().at(0)
        : undefined
      return [
        {
          entry,
          name,
          symbol,
          // What the entry point itself names: a re-export can carry its own comment.
          exported,
          declaration,
          component,
          deprecated: deprecated(exported) || deprecated(symbol),
        },
      ]
    })
  })
  return { checker, values }
}
