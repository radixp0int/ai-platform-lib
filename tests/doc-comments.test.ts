// @vitest-environment node
//
// Every exported component, and every prop it declares, says what it is in a
// doc comment. Editors show that comment on hover and it ships in the type
// declarations, so it is what a person or an agent reads before using it.
import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { libraryExports, root } from './library-exports'

const source = `${path.join(root, 'src')}${path.sep}`.replaceAll('\\', '/')

/** Props that mean the same on every component. */
const UNIVERSAL_PROPS = /^(className|children|id|ref|key|style|aria-.*|data-.*)$/

/** An icon's name already says what it draws. */
const ICONS = 'src/primitives/icons/'

function undocumented() {
  const { checker, values } = libraryExports()
  const documented = (symbol: ts.Symbol) =>
    ts.displayPartsToString(symbol.getDocumentationComment(checker)).trim() !== ''
  const at = (declaration: ts.Declaration) => {
    const file = declaration.getSourceFile()
    const { line } = file.getLineAndCharacterOfPosition(declaration.getStart())
    return `${path.relative(root, file.fileName).replaceAll('\\', '/')}:${line + 1}`
  }

  // Keyed by where the thing is declared: a prop shared by several components is one.
  const missing = new Map<string, string>()
  let components = 0
  for (const { name, symbol, declaration, component } of values) {
    if (!component) continue
    components++

    const icon = at(declaration).startsWith(ICONS)
    if (!icon && !documented(symbol)) missing.set(at(declaration), `<${name}>`)

    const [props] = component.parameters
    if (!props) continue
    const type = checker.getTypeOfSymbolAtLocation(props, declaration)
    for (const member of type.isUnion() ? type.types : [type])
      for (const prop of checker.getPropertiesOfType(member)) {
        if (UNIVERSAL_PROPS.test(prop.getName()) || documented(prop)) continue
        // Only what the library declares: native attributes are React's to describe.
        const own = prop.declarations?.find((d) => d.getSourceFile().fileName.startsWith(source))
        if (own && !at(own).startsWith(ICONS)) missing.set(at(own), `<${name}> ${prop.getName()}`)
      }
  }
  return { components, missing: [...missing].map(([where, what]) => `${where} ${what}`).sort() }
}

describe('doc comments', () => {
  it('are on every exported component and each prop it declares', { timeout: 60_000 }, () => {
    const { components, missing } = undocumented()
    expect(components).toBeGreaterThan(200)
    expect(missing).toEqual([])
  })
})
