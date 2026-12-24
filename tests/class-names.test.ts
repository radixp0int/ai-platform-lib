// @vitest-environment node
//
// Every exported component takes `className` and puts it on what it draws, so an
// app can space and place one without wrapping it.
import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { libraryExports, root } from './library-exports'

/** No element of their own to put a class on, and why. */
const NO_ELEMENT: Record<string, string> = {
  ChatMenuBody: 'several siblings, laid out by its parent',
  FoldNode: 'a React Flow node takes its class from the node',
  InSideMenu: 'a portal into the side menu',
  Markdown: 'the elements of the document itself',
  QueueDraft: 'a render prop',
  QueuedComposer: 'the queue and the composer, as siblings',
  StepNode: 'a React Flow node takes its class from the node',
  WidgetPanel: 'the header and body of the widget’s dialog',
  WorkflowsFlyout: 'several siblings, laid out by its parent',
}

/** The function behind a component, through `memo` or `forwardRef`. */
function implementation(declaration: ts.Declaration): ts.Node {
  if (!ts.isVariableDeclaration(declaration) || !declaration.initializer) return declaration
  let value: ts.Expression = declaration.initializer
  while (ts.isCallExpression(value) && value.arguments[0]) value = value.arguments[0]
  return value
}

/**
 * Whether the function reads the class, or spreads its props into an element. A
 * name destructured and then left alone does not compile (`noUnusedLocals`).
 */
function passesItOn(node: ts.Node): boolean {
  if (ts.isTypeNode(node)) return false
  if (ts.isJsxSpreadAttribute(node)) return true
  // An attribute's own name is not a read of the prop.
  if (ts.isIdentifier(node) && node.text === 'className' && !ts.isJsxAttribute(node.parent))
    return true
  return ts.forEachChild(node, (child) => passesItOn(child) || undefined) ?? false
}

describe('className', () => {
  it('is taken and used by every exported component', { timeout: 60_000 }, () => {
    const { checker, values } = libraryExports()
    const missing: string[] = []
    const unused: string[] = []
    let components = 0
    for (const { name, declaration, component, deprecated } of values) {
      if (!component || deprecated || name in NO_ELEMENT || /Provider$/.test(name)) continue
      components++
      const where = `${path.relative(root, declaration.getSourceFile().fileName)} <${name}>`
      const [props] = component.parameters
      const type = props && checker.getTypeOfSymbolAtLocation(props, declaration)
      const members = type ? (type.isUnion() ? type.types : [type]) : []
      const takes = members.length > 0 && members.every((member) => member.getProperty('className'))
      if (!takes) missing.push(where)
      // Icons are drawn by one factory, which the check above cannot follow.
      else if (
        !where.startsWith('src/primitives/icons/') &&
        !passesItOn(implementation(declaration))
      )
        unused.push(where)
    }
    expect(components).toBeGreaterThan(200)
    expect({ missing, unused }).toEqual({ missing: [], unused: [] })
  })
})
