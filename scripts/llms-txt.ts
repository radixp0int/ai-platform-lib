// Writes llms.txt, the catalog of the package a person or an agent reads before
// using it: what each entry point exports, what it says it is and the main props
// of each component. All of it comes from the source, so edit the doc comments,
// not the file. `npm run llms` rewrites it and tests/llms-txt.test.ts fails
// while it is stale.
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import pkg from '../package.json' with { type: 'json' }
import { libraryExports, root } from '../tests/library-exports.ts'

type Library = ReturnType<typeof libraryExports>
type Export = Library['values'][number]

const source = `${path.join(root, 'src')}${path.sep}`.replaceAll('\\', '/')
const ICONS = `${source}primitives/icons/`
/** Props every component takes the same way, so naming them says nothing. */
const UNIVERSAL_PROPS = /^(className|children|id|ref|key|style|aria-.*|data-.*)$/
/** How many props a line names; the required ones are all named however many. */
const MAIN_PROPS = 8

const fileOf = (node: ts.Node) => node.getSourceFile().fileName
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim()

/** The first paragraph of a doc comment, or its first sentence when that runs long. */
function summary({ checker }: Library, ...symbols: ts.Symbol[]): string {
  for (const symbol of symbols) {
    const comment = ts.displayPartsToString(symbol.getDocumentationComment(checker))
    // A paragraph that leads into an example ends in a colon here.
    const paragraph = oneLine(comment.split(/\n\s*\n/)[0]).replace(/:$/, '.')
    if (!paragraph) continue
    if (paragraph.length <= 160) return paragraph
    return /^.*?[.!?](?= +[A-Z`])/.exec(paragraph)?.[0] ?? paragraph
  }
  return ''
}

/** The choices a prop's `@oldValues` tag names: they still work, and are going. */
function oldValues({ checker }: Library, prop: ts.Symbol) {
  const tag = prop.getJsDocTags(checker).find(({ name }) => name === 'oldValues')
  return ts.displayPartsToString(tag?.text).split(/\s+/).filter(Boolean)
}

/** A prop's type, where it is short enough to help: choices are spelled out. */
function propType(library: Library, prop: ts.Symbol, declaration: ts.Declaration) {
  const { checker } = library
  const type = checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(prop, declaration))
  const going = oldValues(library, prop)
  if (going.length && type.isUnion())
    return type.types
      .flatMap((member) =>
        member.isStringLiteral() && !going.includes(member.value) ? [`'${member.value}'`] : [],
      )
      .join(' | ')
  const [own] = prop.declarations ?? []
  const annotation = own && ts.isPropertySignature(own) ? own.type : undefined
  const written = annotation ? oneLine(annotation.getText()) : ''
  if (type.isStringLiteral()) return `'${type.value}'`
  if (type.isUnion() && type.types.every((member) => member.isStringLiteral())) {
    const choices = checker.typeToString(type, undefined, ts.TypeFormatFlags.InTypeAlias)
    if (choices.length <= 120) return choices.replaceAll('"', "'")
  }
  // React declares a provider's `value` as `T`; say what `T` is here.
  const said = written === 'T' ? checker.typeToString(type) : written
  return said.length <= 40 && !said.includes('{') ? said : ''
}

/**
 * One type for a prop that the members of a union each word their own way, or
 * none when they cannot be joined into something readable.
 */
function joined(types: string[]) {
  const distinct = [...new Set(types)]
  if (distinct.length === 1) return distinct[0]
  if (distinct.some((type) => !type || type.includes('=>'))) return ''
  return [...new Set(distinct.flatMap((type) => type.split(' | ')))].join(' | ')
}

/** The props the library itself declares on a component, required ones first. */
function mainProps(library: Library, item: Export): string {
  const { checker } = library
  const { component, declaration } = item
  const [props] = component!.parameters
  if (!props) return ''
  const type = checker.getTypeOfSymbolAtLocation(props, declaration)
  const members = type.isUnion() ? type.types : [type]

  const found = new Map<string, { props: ts.Symbol[]; optional: boolean }>()
  for (const member of members)
    for (const prop of checker.getPropertiesOfType(member)) {
      const name = prop.getName()
      // A context provider's `value` is declared by React, and it is the point of one.
      const provided = name === 'value' && item.name.endsWith('Provider')
      const own = provided || prop.declarations?.some((d) => fileOf(d).startsWith(source))
      if (!own || UNIVERSAL_PROPS.test(name)) continue
      if (prop.getJsDocTags(checker).some((tag) => tag.name === 'deprecated')) continue
      // `?: never` marks a prop another member of the union takes.
      const value = checker.getTypeOfSymbolAtLocation(prop, declaration)
      if (checker.getNonNullableType(value).flags & ts.TypeFlags.Never) continue

      const optional = Boolean(prop.flags & ts.SymbolFlags.Optional)
      const seen = found.get(name)
      if (seen) {
        seen.props.push(prop)
        seen.optional ||= optional
      } else found.set(name, { props: [prop], optional })
    }

  const all = [...found].map(([name, entry]) => ({
    name,
    props: entry.props,
    optional: entry.optional || entry.props.length < members.length,
  }))
  const required = all.filter((p) => !p.optional)
  const shown = [...required, ...all.filter((p) => p.optional)].slice(
    0,
    Math.max(MAIN_PROPS, required.length),
  )
  const list = shown.map(({ name, props, optional }) => {
    const written = joined(props.map((prop) => propType(library, prop, declaration)))
    return `\`${name}${optional ? '?' : ''}${written ? `: ${written}` : ''}\``
  })
  if (all.length > shown.length) list.push(`${all.length - shown.length} more`)
  return list.join(', ')
}

/** A function's parameter names, so a call can be written from the line. */
function parameters({ checker }: Library, { symbol, declaration }: Export) {
  const [call] = checker.getTypeOfSymbolAtLocation(symbol, declaration).getCallSignatures()
  // A declaration file of a dependency words its functions its own way.
  if (!call || !fileOf(declaration).startsWith(source)) return ''
  const names = call.parameters.map((parameter) => {
    const node = parameter.valueDeclaration
    if (!node || !ts.isParameter(node)) return parameter.getName()
    const name = ts.isIdentifier(node.name) ? node.name.text : 'options'
    const rest = node.dotDotDotToken ? '...' : ''
    return `${rest}${name}${node.questionToken || node.initializer ? '?' : ''}`
  })
  return `(${names.join(', ')})`
}

function line(library: Library, item: Export) {
  const { name, exported, symbol, component } = item
  const said = summary(library, exported, symbol)
  const call = component ? '' : parameters(library, item)
  const props = component ? mainProps(library, item) : ''
  return [
    `- \`${name}${call}\``,
    said && `: ${said}`,
    props && `${/[.!?]$/.test(said) ? '' : '.'} Props: ${props}`,
  ]
    .filter(Boolean)
    .join('')
}

const isIcon = (item: Export) => fileOf(item.declaration).startsWith(ICONS)

const callable = ({ symbol, declaration }: Export, { checker }: Library) => {
  const type = checker.getTypeOfSymbolAtLocation(symbol, declaration)
  return type.getCallSignatures().length + type.getConstructSignatures().length > 0
}

const KINDS: [heading: string, holds: (item: Export, library: Library) => boolean][] = [
  ['Components', (item) => Boolean(item.component)],
  ['Hooks', (item) => /^use[A-Z]/.test(item.name)],
  ['Functions and classes', callable],
  ['Values', () => true],
]

const byName = (a: Export, b: Export) => a.name.localeCompare(b.name, 'en')

/** The specifier an app imports an entry point by, from `exports` in package.json. */
function specifier(entry: string) {
  const [subpath] = Object.entries(pkg.exports).find(([, file]) => file === `./${entry}`)!
  return path.posix.join(pkg.name, subpath)
}

export function llmsTxt(): string {
  const library = libraryExports()
  const live = library.values.filter((item) => !item.deprecated)
  const entries = [...new Set(live.map((item) => item.entry))]
  const styles = Object.keys(pkg.exports)
    .filter((subpath) => subpath.endsWith('.css'))
    .map((subpath) => `\`${path.posix.join(pkg.name, subpath)}\``)

  const out = [
    `# ${pkg.name}`,
    '',
    `> ${pkg.description} React 19, Tailwind 4.`,
    '',
    'Generated from the doc comments by `npm run llms`. Do not edit by hand.',
    '',
    '- Import from the entry point a name is listed under, never from a file under `src/`.',
    `- Stylesheets, after \`@import 'tailwindcss';\`: ${styles.join(', ')}.`,
    '- A `?` marks an optional prop. A component line names its main props; the type',
    '  declarations carry every prop, each with its own doc comment.',
    '- `className`, `children` and native element attributes are not listed.',
    '- Exported types are not listed; they ship in the declarations.',
  ]

  for (const entry of entries) {
    out.push('', `## ${specifier(entry)}`, '', `\`import { … } from '${specifier(entry)}'\``)
    let rest = live.filter((item) => item.entry === entry).sort(byName)
    const icons = rest.filter(isIcon)
    for (const [heading, holds] of KINDS) {
      const items = rest.filter((item) => !isIcon(item) && holds(item, library))
      rest = rest.filter((item) => !items.includes(item))
      if (items.length)
        out.push('', `### ${heading}`, '', ...items.map((item) => line(library, item)))
    }
    if (icons.length)
      out.push(
        '',
        '### Icons',
        '',
        'Each draws what its name says.',
        '',
        icons.map((item) => `\`${item.name}\``).join(', '),
      )
  }
  return `${out.join('\n')}\n`
}

if (process.argv[1] === import.meta.filename) {
  writeFileSync(path.join(root, 'llms.txt'), llmsTxt())
}
