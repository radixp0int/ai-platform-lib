// The code a story shows under "Show code": what an app would write to draw the
// same thing. It is built from the story's own source, so it cannot drift:
//
//   - library names are imported from the package (its name is read from
//     package.json; the root, `/chat` and `/workflows` entry points);
//   - everything else the story leans on (its host component, its sample data)
//     is written out underneath, from the stories and fixtures files;
//   - `{...args}` becomes the props themselves, and `fn()` an empty function.
//
// `tests/usage-code.test.ts` type-checks every result against the package.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

/** What one story shows. */
export type Usage =
  /** The whole example. */
  | { kind: 'code'; code: string }
  /**
   * An args-only story with plain values: Storybook writes the element and
   * keeps it in step with the Controls panel, and these imports go above it.
   */
  | { kind: 'imports'; imports: string }

export type FileUsage = {
  stories: Record<string, Usage>
  /** Library declarations an example had to copy because no entry point exports them. */
  unexported: string[]
  /** Story shapes this could not turn into an example. */
  problems: string[]
}

/** What an example imports from: the package's own name, so a fork that renames it changes one line. */
const PACKAGE_NAME = (
  JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
    name: string
  }
).name

const ENTRIES = [
  ['src/index.ts', PACKAGE_NAME],
  ['src/chat/index.ts', `${PACKAGE_NAME}/chat`],
  ['src/workflows/index.ts', `${PACKAGE_NAME}/workflows`],
] as const

/** Files an example may be copied from: they are written to be read, not imported. */
const SUPPORT = /\.(stories|example|fixtures)\.tsx?$|\/fixtures\//

/**
 * Story-only machinery that a host would replace with its own. The example
 * shows the replacement, not the machinery.
 */
const SHOW_AS: Record<string, { code: string; imports: [from: string, name: string][] }> = {
  'src/components/data-grid/demo-query.fixtures.ts#useDemoQuery': {
    code: `// Yours is TanStack Query, and the grid takes its result as it is:
//   return useQuery({ queryKey: ['tenants'], queryFn: fetchTenants, placeholderData: keepPreviousData })
function useDemoQuery(_options?: { fails?: (attempt: number) => boolean }) {
  const [dataUpdatedAt] = useState(Date.now)
  return { isFetching: false, dataUpdatedAt, refetch: () => Promise.resolve({ isError: false }) }
}`,
    imports: [['react', 'useState']],
  },
  'src/chat/fixtures/simulatedNetwork.ts#useSimulatedResponder': {
    code: `// Your server's address: this speaks the library's WebSocket protocol.
function useSimulatedResponder(_condition?: string) {
  return useMemo(() => createWsResponder('wss://your-server.example/chat'), [])
}`,
    imports: [
      ['react', 'useMemo'],
      [`${PACKAGE_NAME}/chat`, 'createWsResponder'],
    ],
  },
}

/** A long sample list keeps its first rows; the rest say how many they were. */
const KEEP_ROWS = 3
const LONG_LIST_LINES = 40

export const isComponentStory = (file: string) =>
  /\/src\/(?!recipes\/).*\.stories\.tsx$/.test(file.replaceAll('\\', '/'))

type Edit = { start: number; end: number; text: string }
type Imported = {
  imported: string
  local: string
  typeOnly: boolean
  form: 'named' | 'default' | 'namespace'
}
type Arg = { name?: string; node: ts.ObjectLiteralElementLike | ts.Expression }
type Factory = Map<string, ts.Expression>
type Shape = {
  render?: { node: ts.Node; factory?: Factory }
  args: Map<string, Arg>
  decorators: ts.Expression[]
  /** `parameters.docs.source.code`, when a story writes its own. */
  written?: ts.Expression
}

export type Generator = {
  generate: (file: string) => FileUsage
  /** Call when a source file changes, so the next result reads it again. */
  invalidate: () => void
  /** Every component story file in the project. */
  storyFiles: () => string[]
}

export function createGenerator(root: string): Generator {
  // Files the package exports by name, such as its stylesheets.
  const manifest = JSON.parse(ts.sys.readFile(path.join(root, 'package.json'))!) as {
    exports: Record<string, string>
  }
  const subpaths = new Map(
    Object.entries(manifest.exports).map(([name, file]) => [
      path.join(root, file),
      PACKAGE_NAME + name.slice(1),
    ]),
  )
  let program: ts.Program | undefined
  let stale = false

  const load = () => {
    if (program && !stale) return program
    const config = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile)
    const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root)
    program = ts.createProgram({
      rootNames: parsed.fileNames,
      options: parsed.options,
      oldProgram: program,
    })
    stale = false
    return program
  }

  return {
    invalidate: () => {
      stale = true
    },
    storyFiles: () =>
      load()
        .getRootFileNames()
        .filter(isComponentStory)
        .map((file) => path.resolve(file))
        .sort(),
    generate: (file) => generateFile(root, load(), subpaths, file),
  }
}

function generateFile(
  root: string,
  program: ts.Program,
  subpaths: Map<string, string>,
  file: string,
): FileUsage {
  const checker = program.getTypeChecker()
  const result: FileUsage = { stories: {}, unexported: [], problems: [] }
  const source = program.getSourceFile(file)
  if (!source) {
    result.problems.push(`${file} is not part of the TypeScript project`)
    return result
  }
  const relative = (f: string) => path.relative(root, f).replaceAll('\\', '/')

  const follow = (symbol: ts.Symbol) =>
    symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol

  const published = new Map<ts.Symbol, { name: string; from: string }>()
  for (const [entry, from] of ENTRIES) {
    const module = checker.getSymbolAtLocation(program.getSourceFile(path.join(root, entry))!)!
    for (const exported of checker.getExportsOfModule(module)) {
      const target = follow(exported)
      if (!published.has(target)) published.set(target, { name: exported.name, from })
    }
  }

  const unwrap = (node: ts.Expression): ts.Expression =>
    ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isParenthesizedExpression(node) ||
    ts.isNonNullExpression(node)
      ? unwrap(node.expression)
      : node

  // ── Reading the file's meta and stories ──────────────────────────────────
  const locals = new Map<string, ts.Expression>()
  const functions = new Map<string, ts.FunctionDeclaration>()
  const exported: string[] = []
  for (const statement of source.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name) {
      functions.set(statement.name.text, statement)
    }
    if (!ts.isVariableStatement(statement)) continue
    const isExport = statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || !declaration.initializer) continue
      locals.set(declaration.name.text, declaration.initializer)
      if (isExport) exported.push(declaration.name.text)
    }
  }
  const metaNode = locals.get('meta') && unwrap(locals.get('meta')!)
  const meta = metaNode && ts.isObjectLiteralExpression(metaNode) ? metaNode : undefined

  const empty = (): Shape => ({ args: new Map(), decorators: [] })

  /** `object.key`, read through local constants. */
  function member(node: ts.Expression | undefined, key: string): ts.Expression | undefined {
    if (!node) return undefined
    let value = unwrap(node)
    if (ts.isIdentifier(value)) value = unwrap(locals.get(value.text) ?? value)
    if (!ts.isObjectLiteralExpression(value)) return undefined
    const found = value.properties.find((p) => p.name?.getText() === key)
    if (!found) return undefined
    if (ts.isPropertyAssignment(found)) return found.initializer
    return ts.isShorthandPropertyAssignment(found) ? locals.get(key) : undefined
  }

  /** Reads a story (or meta) object, following spreads, other stories and factories. */
  function shapeOf(node: ts.Expression, into: Shape = empty(), factory?: Factory): Shape {
    const value = unwrap(node)
    if (ts.isIdentifier(value)) {
      const local = locals.get(value.text)
      return local ? shapeOf(local, into, factory) : into
    }
    if (ts.isCallExpression(value) && ts.isIdentifier(value.expression)) {
      const maker = locals.get(value.expression.text)
      if (maker && ts.isArrowFunction(maker) && !ts.isBlock(maker.body)) {
        const params: Factory = new Map()
        maker.parameters.forEach((p, i) => {
          if (value.arguments[i]) params.set(p.name.getText(), value.arguments[i])
        })
        return shapeOf(maker.body, into, params)
      }
      return into
    }
    if (!ts.isObjectLiteralExpression(value)) return into
    for (const property of value.properties) {
      if (ts.isSpreadAssignment(property)) {
        shapeOf(property.expression, into, factory)
        continue
      }
      const key = property.name?.getText()
      if (key === 'render') {
        if (ts.isMethodDeclaration(property)) into.render = { node: property, factory }
        else {
          let expression: ts.Expression = ts.isPropertyAssignment(property)
            ? unwrap(property.initializer)
            : (property.name as ts.Identifier)
          // `render: Other.render`
          if (ts.isPropertyAccessExpression(expression) && ts.isIdentifier(expression.expression)) {
            const other = locals.get(expression.expression.text)
            const found = other && shapeOf(other).render
            if (found) into.render = found
            continue
          }
          if (ts.isIdentifier(expression)) {
            const named = locals.get(expression.text)
            if (named) expression = unwrap(named)
          }
          const declared = ts.isIdentifier(expression) && functions.get(expression.text)
          into.render = { node: declared || expression, factory }
        }
      } else if (key === 'args' && ts.isPropertyAssignment(property)) {
        readArgs(property.initializer, into.args)
      } else if (key === 'parameters' && ts.isPropertyAssignment(property)) {
        const written = member(member(member(property.initializer, 'docs'), 'source'), 'code')
        if (written) into.written = written
      } else if (key === 'decorators' && ts.isPropertyAssignment(property)) {
        const list = unwrap(property.initializer)
        if (ts.isArrayLiteralExpression(list)) into.decorators.push(...list.elements)
      }
    }
    return into
  }

  function readArgs(node: ts.Expression, into: Map<string, Arg>) {
    const value = unwrap(node)
    if (ts.isIdentifier(value)) {
      const local = locals.get(value.text)
      if (local) readArgs(local, into)
      else into.set(`...${value.text}`, { node: value })
      return
    }
    // `Other.args`
    if (
      ts.isPropertyAccessExpression(value) &&
      value.name.text === 'args' &&
      ts.isIdentifier(value.expression)
    ) {
      const other = locals.get(value.expression.text)
      if (other) for (const [k, v] of shapeOf(other).args) into.set(k, v)
      return
    }
    if (!ts.isObjectLiteralExpression(value)) {
      into.set(`...${value.getText()}`, { node: value })
      return
    }
    for (const property of value.properties) {
      if (ts.isSpreadAssignment(property)) readArgs(property.expression, into)
      else {
        const name = property.name!.getText().replace(/^['"]|['"]$/g, '')
        into.delete(name)
        into.set(name, { name, node: property })
      }
    }
  }

  const componentName = (() => {
    const property = meta?.properties.find((p) => p.name?.getText() === 'component')
    return property && ts.isPropertyAssignment(property) ? property.initializer : undefined
  })()

  /**
   * A component whose props are one of several shapes: the meta's args for one
   * shape are left on a story that picks another, where they do not apply.
   */
  function dropOtherVariants(args: Map<string, Arg>) {
    if (!componentName) return
    const signature = checker.getTypeAtLocation(componentName).getCallSignatures()[0]
    const parameter = signature?.getParameters()[0]
    if (!parameter) return
    const props = checker.getTypeOfSymbolAtLocation(parameter, componentName)
    if (!props.isUnion()) return
    const typeOf = (symbol: ts.Symbol) => checker.getTypeOfSymbolAtLocation(symbol, componentName!)
    const parts = (type: ts.Type) => (type.isUnion() ? type.types : [type])
    const fits = props.types.filter((shape) =>
      [...args.values()].every((arg) => {
        if (!arg.name || !ts.isPropertyAssignment(arg.node)) return true
        const value = arg.node.initializer
        const property = shape.getProperty(arg.name)
        if (!property || !ts.isStringLiteral(value)) return true
        const allowed = parts(typeOf(property)).filter((p) => !(p.flags & ts.TypeFlags.Undefined))
        if (!allowed.every((p) => p.isStringLiteral())) return true
        return allowed.some((p) => p.isStringLiteral() && p.value === value.text)
      }),
    )
    if (!fits.length) return
    for (const [key, arg] of args) {
      if (!arg.name) continue
      const applies = fits.some((shape) => {
        const property = shape.getProperty(arg.name!)
        return property && parts(typeOf(property)).some((p) => !(p.flags & ts.TypeFlags.Undefined))
      })
      if (!applies && !arg.name.includes('-')) args.delete(key)
    }
  }

  // ── One example ──────────────────────────────────────────────────────────
  function build(name: string): Usage | undefined {
    const own = shapeOf(locals.get(name)!)
    const base = meta ? shapeOf(meta) : empty()
    if (own.written) {
      const written = unwrap(own.written)
      const value = ts.isIdentifier(written) ? unwrap(locals.get(written.text) ?? written) : written
      if (ts.isStringLiteralLike(value)) return { kind: 'code', code: value.text }
      result.problems.push(`${name}: its own source code is not a string literal`)
      return undefined
    }
    const args = new Map([...base.args, ...own.args])
    // A spread arg wins over what was set before it, so that is not written.
    for (const [key, arg] of args) {
      if (arg.name !== undefined) continue
      const spread = checker.getTypeAtLocation(arg.node as ts.Expression).getProperties()
      for (const earlier of args.keys()) {
        if (earlier === key) break
        if (spread.some((p) => p.name === earlier)) args.delete(earlier)
      }
    }
    dropOtherVariants(args)
    const render = own.render ?? base.render
    const providers = [...own.decorators, ...base.decorators].filter((d) =>
      /<\w+Provider\b/.test(d.getText()),
    )

    const imports = new Map<string, Map<string, Imported>>()
    const addImport = (from: string, entry: Imported) => {
      const list = imports.get(from) ?? new Map<string, Imported>()
      const before = list.get(entry.local)
      list.set(entry.local, { ...entry, typeOnly: entry.typeOnly && (before?.typeOnly ?? true) })
      imports.set(from, list)
    }
    const included: string[] = []
    const visited = new Set<ts.Node | string>()
    const taken = new Map<string, ts.Node>()

    /** Follows every name used inside `node`, bringing in what defines it. */
    function collect(node: ts.Node, skip?: (child: ts.Node) => boolean) {
      if (skip?.(node)) return
      if (ts.isIdentifier(node)) reference(node, node.getSourceFile())
      ts.forEachChild(node, (child) => collect(child, skip))
    }

    function reference(id: ts.Identifier, from: ts.SourceFile) {
      const parent = id.parent
      const symbol =
        parent && ts.isShorthandPropertyAssignment(parent) && parent.name === id
          ? checker.getShorthandAssignmentValueSymbol(parent)
          : checker.getSymbolAtLocation(id)
      const declaration = symbol?.declarations?.[0]
      if (!symbol || !declaration) return

      if (
        ts.isImportSpecifier(declaration) ||
        ts.isImportClause(declaration) ||
        ts.isNamespaceImport(declaration)
      ) {
        const statement = ts.findAncestor(declaration, ts.isImportDeclaration)!
        const specifier = (statement.moduleSpecifier as ts.StringLiteral).text
        const form = ts.isImportClause(declaration)
          ? 'default'
          : ts.isNamespaceImport(declaration)
            ? 'namespace'
            : 'named'
        const imported = ts.isImportSpecifier(declaration)
          ? (declaration.propertyName ?? declaration.name).text
          : id.text
        const typeOnly = !(follow(symbol).flags & ts.SymbolFlags.Value)
        if (!specifier.startsWith('.')) {
          if (specifier === 'storybook/test' && imported === 'fn') return
          if (/^(storybook|@storybook)\b/.test(specifier)) {
            result.problems.push(`${name}: uses ${imported} from ${specifier}`)
            return
          }
          addImport(specifier, { imported, local: id.text, typeOnly, form })
          return
        }
        const [file, query] = specifier.split('?')
        const subpath = subpaths.get(path.resolve(path.dirname(from.fileName), file))
        if (subpath) {
          const spec = query ? `${subpath}?${query}` : subpath
          addImport(spec, { imported, local: id.text, typeOnly: false, form })
          return
        }
        const target = follow(symbol)
        // `import * as Icons from '.'`, for a story that walks a whole folder:
        // name each export, then gather them under the same name.
        if (form === 'namespace') {
          const names = checker.getExportsOfModule(target).flatMap((member) => {
            const found = published.get(follow(member))
            if (!found || !(follow(member).flags & ts.SymbolFlags.Value)) return []
            addImport(found.from, {
              imported: found.name,
              local: found.name,
              typeOnly: false,
              form: 'named',
            })
            return [found.name]
          })
          if (names.length && !visited.has(`namespace ${id.text}`)) {
            visited.add(`namespace ${id.text}`)
            included.push(`const ${id.text} = {\n${names.map((n) => `  ${n},`).join('\n')}\n}`)
          }
          return
        }
        const known = published.get(target)
        if (known) {
          addImport(known.from, { imported: known.name, local: id.text, typeOnly, form: 'named' })
          return
        }
        include(target, id.text)
        return
      }

      // A top-level declaration of some file in this project.
      const statement = topStatement(declaration)
      if (!statement || statement.getSourceFile().fileName.includes('/node_modules/')) return
      if (statement.getSourceFile().isDeclarationFile) return
      // Imported from the package, unless it is a story file's own copy.
      const known = published.get(symbol)
      const file = statement.getSourceFile()
      if (known && (file !== from || !SUPPORT.test(file.fileName))) {
        addImport(known.from, {
          imported: known.name,
          local: id.text,
          typeOnly: !(symbol.flags & ts.SymbolFlags.Value),
          form: 'named',
        })
        return
      }
      include(symbol, id.text)
    }

    function topStatement(declaration: ts.Declaration): ts.Statement | undefined {
      // A name destructured by a declaration belongs to it; one destructured
      // by a parameter is local.
      let owner: ts.Node = declaration
      while (
        ts.isBindingElement(owner) ||
        ts.isObjectBindingPattern(owner) ||
        ts.isArrayBindingPattern(owner)
      ) {
        owner = owner.parent
      }
      const node = ts.isVariableDeclaration(owner) ? owner.parent.parent : owner
      if (!node || !node.parent || !ts.isSourceFile(node.parent)) return undefined
      return ts.isVariableStatement(node) ||
        ts.isFunctionDeclaration(node) ||
        ts.isClassDeclaration(node) ||
        ts.isTypeAliasDeclaration(node) ||
        ts.isInterfaceDeclaration(node) ||
        ts.isEnumDeclaration(node)
        ? node
        : undefined
    }

    function include(symbol: ts.Symbol, local: string) {
      const declaration = symbol.declarations?.[0]
      const statement = declaration && topStatement(declaration)
      if (!statement) {
        result.problems.push(`${name}: cannot write out ${local}`)
        return
      }
      const from = statement.getSourceFile()
      const id = `${relative(from.fileName)}#${symbol.name}`
      // `import { queue as initialQueue }`: the declaration keeps its name, and
      // the name the story calls it by is introduced after it.
      const alias = () => {
        const declared = symbol.name === 'default' ? undefined : symbol.name
        if (!declared || declared === local || visited.has(`${id} as ${local}`)) return
        visited.add(`${id} as ${local}`)
        const type = !(symbol.flags & ts.SymbolFlags.Value)
        included.push(`${type ? 'type' : 'const'} ${local} = ${declared}`)
      }
      const shown = SHOW_AS[id]
      if (shown) {
        if (visited.has(id)) return
        visited.add(id)
        for (const [spec, imported] of shown.imports) {
          addImport(spec, { imported, local: imported, typeOnly: false, form: 'named' })
        }
        included.push(shown.code)
        return
      }
      const clash = taken.get(symbol.name)
      if (clash && clash !== statement) {
        result.problems.push(`${name}: two declarations are called ${symbol.name}`)
      }
      taken.set(symbol.name, statement)
      if (!visited.has(statement)) {
        visited.add(statement)
        if (!SUPPORT.test(from.fileName.replaceAll('\\', '/'))) result.unexported.push(id)
        collect(statement)
        included.push(print(statement))
      }
      alias()
    }

    // ── Text ───────────────────────────────────────────────────────────────
    /** `fn()` and `export`, which mean nothing in an app, and long sample lists. */
    function edits(node: ts.Node): Edit[] {
      const list: Edit[] = []
      const walk = (child: ts.Node) => {
        if (ts.isCallExpression(child) && isStoryFn(child.expression)) {
          // A callback kept in a constant is called with whatever it is handed.
          const text = ts.isVariableDeclaration(child.parent)
            ? '(...values: unknown[]) => console.log(...values)'
            : '() => {}'
          list.push({ start: child.getStart(), end: child.end, text })
          return
        }
        ts.forEachChild(child, walk)
      }
      walk(node)
      if (ts.isVariableStatement(node)) {
        for (const declaration of node.declarationList.declarations) {
          const value = declaration.initializer
          if (!value || !ts.isArrayLiteralExpression(value)) continue
          const lines = value.getText().split('\n').length
          if (lines <= LONG_LIST_LINES || value.elements.length <= KEEP_ROWS + 1) continue
          if (!value.elements.every(isRow)) continue
          const kept = value.elements[KEEP_ROWS - 1]
          list.push({
            start: kept.end,
            end: value.end - 1,
            text: `,\n  // …and ${value.elements.length - KEEP_ROWS} more like these\n`,
          })
        }
      }
      return list
    }

    function isUseArgs(expression: ts.Expression) {
      if (!ts.isIdentifier(expression) || expression.text !== 'useArgs') return false
      const declaration = checker.getSymbolAtLocation(expression)?.declarations?.[0]
      return Boolean(declaration && ts.isImportSpecifier(declaration))
    }

    /** `replacement`, indented to sit where `node` was. */
    function placed(replacement: string, node: ts.Node) {
      const file = node.getSourceFile().text
      const lineStart = file.lastIndexOf('\n', node.getStart()) + 1
      const by = /^[ \t]*/.exec(file.slice(lineStart))![0]
      return replacement
        .split('\n')
        .map((l, i) => (i && l ? by + l : l))
        .join('\n')
    }

    /** A literal with no functions or elements in it: sample data. */
    function isRow(value: ts.Expression): boolean {
      const v = unwrap(value)
      if (ts.isArrayLiteralExpression(v)) return v.elements.every(isRow)
      if (ts.isObjectLiteralExpression(v)) {
        return v.properties.every((p) => ts.isPropertyAssignment(p) && isRow(p.initializer))
      }
      return !(
        ts.isArrowFunction(v) ||
        ts.isFunctionExpression(v) ||
        ts.isJsxElement(v) ||
        ts.isJsxSelfClosingElement(v) ||
        ts.isJsxFragment(v)
      )
    }

    function isStoryFn(expression: ts.Expression) {
      if (!ts.isIdentifier(expression)) return false
      const declaration = checker.getSymbolAtLocation(expression)?.declarations?.[0]
      if (!declaration || !ts.isImportSpecifier(declaration)) return false
      const statement = ts.findAncestor(declaration, ts.isImportDeclaration)!
      return (
        (statement.moduleSpecifier as ts.StringLiteral).text === 'storybook/test' &&
        expression.text === 'fn'
      )
    }

    /** The node's source with edits applied, its indentation taken back to zero. */
    function text(node: ts.Node, extra: Edit[] = [], start = node.getStart()): string {
      const file = node.getSourceFile().text
      const all = [...edits(node), ...extra].sort((a, b) => a.start - b.start || b.end - a.end)
      let out = ''
      let at = start
      for (const edit of all) {
        if (edit.start < at) continue
        out += file.slice(at, edit.start) + edit.text
        at = edit.end
      }
      out += file.slice(at, node.end)
      const lineStart = file.lastIndexOf('\n', node.getStart()) + 1
      const indent = /^[ \t]*/.exec(file.slice(lineStart))![0].length
      return dedent(out, indent)
    }

    function print(statement: ts.Statement): string {
      const file = statement.getSourceFile().text
      const comments = ts.getLeadingCommentRanges(file, statement.pos) ?? []
      // Only the comment touching the declaration is about it.
      let from = statement.getStart()
      for (const comment of [...comments].reverse()) {
        if (/\n[ \t]*\n/.test(file.slice(comment.end, from))) break
        from = comment.pos
      }
      const modifiers = ts.canHaveModifiers(statement) ? (ts.getModifiers(statement) ?? []) : []
      const dropped = modifiers
        .filter(
          (m) => m.kind === ts.SyntaxKind.ExportKeyword || m.kind === ts.SyntaxKind.DefaultKeyword,
        )
        .map((m) => ({ start: m.getStart(), end: m.end + 1, text: '' }))
      return text(statement, dropped, from)
    }

    /** An arg set to `undefined` is one a story takes away. */
    function isUnset(arg: Arg) {
      return (
        arg.name !== undefined &&
        ts.isPropertyAssignment(arg.node) &&
        arg.node.initializer.getText() === 'undefined'
      )
    }

    /** One arg as a JSX attribute. `children` is handled by the element. */
    function attribute(arg: Arg): string {
      const node = arg.node
      if (arg.name === undefined) return `{...${text(node)}}`
      if (ts.isShorthandPropertyAssignment(node)) return `${arg.name}={${node.name.text}}`
      if (ts.isMethodDeclaration(node)) {
        return `${arg.name}={function ${text(node)}}`
      }
      const value = (node as ts.PropertyAssignment).initializer
      if (ts.isStringLiteral(value) && !/["\\\n]/.test(value.text)) {
        return `${arg.name}="${value.text}"`
      }
      if (value.kind === ts.SyntaxKind.TrueKeyword) return arg.name
      return `${arg.name}={${text(value)}}`
    }

    function child(arg: Arg): string {
      const node = arg.node
      if (ts.isShorthandPropertyAssignment(node)) return `{${node.name.text}}`
      const value = unwrap((node as ts.PropertyAssignment).initializer)
      if (ts.isStringLiteral(value) && !/[{}<>\n]/.test(value.text)) return value.text
      if (ts.isJsxElement(value) || ts.isJsxSelfClosingElement(value) || ts.isJsxFragment(value)) {
        return text(value)
      }
      return `{${text(value)}}`
    }

    function element(tag: string, attributes: string[], children?: string, open?: boolean): string {
      const flat = [tag, ...attributes].join(' ')
      const long = flat.length > 76 || flat.includes('\n')
      const start = long
        ? `<${tag}\n${attributes.map((a) => indent(a, 2)).join('\n')}\n`
        : `<${flat}`
      if (open) return `${start}>`
      if (children === undefined) {
        return attributes.length ? `${start}${long ? '' : ' '}/>` : `<${tag} />`
      }
      const inline = `${start}>${children}</${tag}>`
      return !inline.includes('\n') && inline.length <= 80
        ? inline
        : `${start}>\n${indent(children, 2)}\n</${tag}>`
    }

    const followArgs = () => {
      for (const arg of args.values()) {
        collect(arg.node, (n) => ts.isCallExpression(n) && isStoryFn(n.expression))
      }
    }

    // `as ComponentProps<…>` types the values as the component does, without
    // asking for every prop.
    function argsObject(declared: string): string {
      followArgs()
      const lines = [...args.values()].map((arg) =>
        arg.name === undefined ? `...${text(arg.node)},` : `${text(arg.node)},`,
      )
      let typed = ''
      if (componentName && ts.isIdentifier(componentName) && lines.length) {
        collect(componentName)
        addImport('react', {
          imported: 'ComponentProps',
          local: 'ComponentProps',
          typeOnly: true,
          form: 'named',
        })
        typed = ` as ComponentProps<typeof ${componentName.text}>`
      }
      const body = lines.map((l) => indent(l, 2)).join('\n')
      return lines.length ? `const ${declared} = {\n${body}\n}${typed}` : `const ${declared} = {}`
    }

    let example: string
    if (render) {
      let node: ts.Node = render.node
      const factory = render.factory
      if (
        !ts.isArrowFunction(node) &&
        !ts.isFunctionExpression(node) &&
        !ts.isMethodDeclaration(node) &&
        !ts.isFunctionDeclaration(node)
      ) {
        result.problems.push(`${name}: render is not a function this can read`)
        return undefined
      }
      const [first, second] = node.parameters
      if (second && node.body && usesName(node.body, second.name.getText())) {
        result.problems.push(`${name}: render reads the story context`)
        return undefined
      }
      let body: ts.Node = node.body!
      if (ts.isExpression(body)) body = unwrap(body)
      // A factory's `() => <>{node}</>` is the node it was handed.
      if (factory && ts.isJsxFragment(body)) {
        const kids = body.children.filter((c) => !ts.isJsxText(c) || c.text.trim())
        if (kids.length === 1 && ts.isJsxExpression(kids[0]) && kids[0].expression) {
          const inner = kids[0].expression
          const handed = ts.isIdentifier(inner) && factory.get(inner.text)
          if (handed) body = unwrap(handed)
        }
      }

      const param = first && ts.isIdentifier(first.name) ? first.name.text : undefined
      let needsArgs = Boolean(first && !param)
      // Elements written with `{...args}`, and `useArgs()` statements.
      const spreading: (ts.JsxOpeningElement | ts.JsxSelfClosingElement)[] = []
      const spreads = new Set<ts.Node>()
      const synced: ts.VariableStatement[] = []
      const scan = (n: ts.Node) => {
        if (param && (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n))) {
          const own = n.attributes.properties.filter(
            (a) => ts.isJsxSpreadAttribute(a) && a.expression.getText() === param,
          )
          if (own.length) spreading.push(n)
          own.forEach((a) => spreads.add(a))
        }
        if (ts.isVariableStatement(n)) {
          const value = n.declarationList.declarations[0].initializer
          if (value && ts.isCallExpression(value) && isUseArgs(value.expression)) synced.push(n)
        }
        if (
          param &&
          ts.isIdentifier(n) &&
          n.text === param &&
          !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) &&
          !(ts.isJsxSpreadAttribute(n.parent) && spreads.has(n.parent)) &&
          !ts.isJsxAttribute(n.parent) &&
          !(ts.isPropertyAssignment(n.parent) && n.parent.name === n)
        ) {
          needsArgs = true
        }
        ts.forEachChild(n, scan)
      }
      scan(body)
      if (spreading.length || needsArgs || synced.length) followArgs()
      collect(
        body,
        (n) =>
          spreads.has(n) ||
          synced.includes(n as ts.VariableStatement) ||
          (ts.isCallExpression(n) && isStoryFn(n.expression)),
      )

      const extra: Edit[] = []
      for (const opening of spreading) {
        const attributes = [...opening.attributes.properties]
        const closes = ts.isJsxSelfClosingElement(opening)
        const hasContent =
          !closes &&
          (opening.parent as ts.JsxElement).children.some((c) => !ts.isJsxText(c) || c.text.trim())
        const written: string[] = []
        let content: string | undefined
        for (const [i, attr] of attributes.entries()) {
          if (spreads.has(attr)) {
            // Attributes after the spread win over it, as do the element's children.
            const later = new Set(
              attributes.slice(i + 1).flatMap((a) => (a.name ? [a.name.getText()] : [])),
            )
            for (const arg of args.values()) {
              if (isUnset(arg) || (arg.name && later.has(arg.name))) continue
              if (arg.name !== 'children') written.push(attribute(arg))
              else if (!hasContent) {
                if (closes) content = child(arg)
                else written.push(`children={${child(arg)}}`)
              }
            }
          } else {
            // An attribute the spread replaces is left out.
            const replaced =
              attr.name &&
              attributes.slice(i + 1).some((a) => spreads.has(a)) &&
              args.has(attr.name.getText())
            if (!replaced) written.push(text(attr))
          }
        }
        const tag =
          opening.tagName.getText() +
          (opening.typeArguments
            ? `<${opening.typeArguments.map((a) => a.getText()).join(', ')}>`
            : '')
        const next =
          content === undefined
            ? element(tag, written, undefined, !closes)
            : element(tag, written, content)
        extra.push({ start: opening.getStart(), end: opening.end, text: placed(next, opening) })
      }

      let declare = ''
      for (const statement of synced) {
        const declaration = statement.declarationList.declarations[0]
        const call = declaration.initializer as ts.CallExpression
        if (!ts.isArrayBindingPattern(declaration.name)) continue
        const [value, update] = declaration.name.elements.map((e) => e.getText())
        const type = call.typeArguments?.[0]
        if (type) collect(type)
        const typed = type ? `<${type.getText()}>` : ''
        addImport('react', {
          imported: 'useState',
          local: 'useState',
          typeOnly: false,
          form: 'named',
        })
        followArgs()
        const initial = [...args.values()]
          .map((a) => (a.name === undefined ? `...${text(a.node)},` : `${text(a.node)},`))
          .map((l) => indent(l, 2))
          .join('\n')
        const cast = type ? ` as ${type.getText()}` : ''
        const next = [
          `const [${value}, setArgs] = useState${typed}({\n${initial}\n}${cast})`,
          `const ${update ?? 'updateArgs'} = (next: object) =>`,
          `  setArgs((current) => ({ ...current, ...next })${cast})`,
        ].join('\n')
        extra.push({
          start: statement.getStart(),
          end: statement.end,
          text: placed(next, statement),
        })
      }
      if (needsArgs) {
        declare = param
          ? argsObject(param)
          : `${argsObject('props')}\nconst ${first!.name.getText()} = props`
      }

      if (ts.isBlock(body)) {
        const inner = text(body, extra)
          .replace(/^\{[ \t]*\n?/, '')
          .replace(/\n?[ \t]*\}$/, '')
        example = fn([declare, dedent(inner, undefined)])
      } else {
        example = fn([declare, returns(text(body, extra))])
      }
    } else {
      if (!componentName || !ts.isIdentifier(componentName)) return undefined
      if (!providers.length && [...args.values()].every((a) => isPlain(a))) {
        collect(componentName)
        return { kind: 'imports', imports: printImports(imports) }
      }
      collect(componentName)
      followArgs()
      const childArg = args.get('children')
      const written = [...args.values()].filter((a) => a !== childArg && !isUnset(a)).map(attribute)
      example = fn([
        returns(element(componentName.text, written, childArg ? child(childArg) : undefined)),
      ])
    }

    // Providers a decorator wraps the story in are part of using the component.
    for (const provider of providers) {
      let found: ts.JsxElement | undefined
      const walk = (n: ts.Node) => {
        if (
          !found &&
          ts.isJsxElement(n) &&
          n.openingElement.tagName.getText().endsWith('Provider')
        ) {
          found = n
        } else ts.forEachChild(n, walk)
      }
      walk(provider)
      if (!found) continue
      const opening = found.openingElement
      collect(opening)
      const tag = opening.tagName.getText()
      const attributes = opening.attributes.properties.map((a) => text(a))
      example = example.replace('export default function Example', 'function Content')
      const wrapped = element(tag, attributes, '<Content />')
      example += `\n\n${fn([returns(wrapped)])}`
    }

    return {
      kind: 'code',
      code: [printImports(imports), ...included, example].filter(Boolean).join('\n\n') + '\n',
    }

    function isPlain(arg: Arg): boolean {
      if (arg.name === undefined || !ts.isPropertyAssignment(arg.node)) return false
      const plain = (value: ts.Expression): boolean => {
        const v = unwrap(value)
        if (ts.isStringLiteralLike(v) || ts.isNumericLiteral(v)) return true
        if (v.getText() === 'undefined') return true
        if (
          v.kind === ts.SyntaxKind.TrueKeyword ||
          v.kind === ts.SyntaxKind.FalseKeyword ||
          v.kind === ts.SyntaxKind.NullKeyword
        )
          return true
        if (ts.isPrefixUnaryExpression(v)) return ts.isNumericLiteral(v.operand)
        if (ts.isCallExpression(v)) return isStoryFn(v.expression)
        if (ts.isArrayLiteralExpression(v)) return v.elements.every(plain)
        if (ts.isObjectLiteralExpression(v))
          return v.properties.every((p) => ts.isPropertyAssignment(p) && plain(p.initializer))
        return false
      }
      return plain(arg.node.initializer)
    }
  }

  for (const name of exported) {
    const usage = build(name)
    if (usage) result.stories[name] = usage
  }
  result.unexported = [...new Set(result.unexported)]
  result.problems = [...new Set(result.problems)]
  return result
}

function usesName(node: ts.Node, name: string): boolean {
  if (ts.isIdentifier(node) && node.text === name) return true
  return Boolean(ts.forEachChild(node, (c) => usesName(c, name) || undefined))
}

/** Removes `by` leading spaces from every line after the first; all of the common ones if not given. */
function dedent(value: string, by: number | undefined): string {
  const lines = value.split('\n')
  if (by === undefined) {
    const depths = lines.filter((l) => l.trim()).map((l) => /^ */.exec(l)![0].length)
    const common = depths.length ? Math.min(...depths) : 0
    return lines.map((l) => l.slice(common)).join('\n')
  }
  return lines.map((l, i) => (i === 0 ? l : l.replace(new RegExp(`^ {0,${by}}`), ''))).join('\n')
}

const indent = (value: string, by: number) =>
  value
    .split('\n')
    .map((l) => (l ? ' '.repeat(by) + l : l))
    .join('\n')

function returns(value: string): string {
  return value.includes('\n') ? `return (\n${indent(value, 2)}\n)` : `return ${value}`
}

function fn(parts: string[]): string {
  const body = parts.filter(Boolean).join('\n\n')
  return `export default function Example() {\n${indent(body, 2)}\n}`
}

const ORDER = ['react', ...ENTRIES.map(([, from]) => from)]

function printImports(imports: Map<string, Map<string, Imported>>): string {
  const rank = (from: string) => (ORDER.indexOf(from) + 1 || 1.5) as number
  return [...imports.keys()]
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .flatMap((from) => {
      const list = [...imports.get(from)!.values()]
      const lines: string[] = []
      for (const one of list.filter((i) => i.form !== 'named')) {
        const as = one.form === 'namespace' ? `* as ${one.local}` : one.local
        lines.push(`import ${one.typeOnly ? 'type ' : ''}${as} from '${from}'`)
      }
      const named = list
        .filter((i) => i.form === 'named')
        .sort((a, b) => a.local.localeCompare(b.local))
      if (named.length) {
        const allTypes = named.every((i) => i.typeOnly)
        const names = named.map(
          (i) =>
            `${!allTypes && i.typeOnly ? 'type ' : ''}${i.imported === i.local ? i.local : `${i.imported} as ${i.local}`}`,
        )
        const head = `import ${allTypes ? 'type ' : ''}`
        const flat = `${head}{ ${names.join(', ')} } from '${from}'`
        lines.push(
          flat.length <= 90
            ? flat
            : `${head}{\n${names.map((n) => `  ${n},`).join('\n')}\n} from '${from}'`,
        )
      }
      return lines
    })
    .join('\n')
}
