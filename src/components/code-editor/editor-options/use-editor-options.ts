import { useEffect, useState } from 'react'
import type { EditorOptions } from './editor-options'

/** The status row shows unless the options turn it off. */
export function statusBarShown(option: EditorOptions['statusBar']) {
  return option === undefined || option === true || option === 'on'
}

/**
 * The display switches `CodeEditor` and `DiffViewer` share: word wrap, line
 * numbers and the status row. Each starts from the `options` prop and from
 * then on follows the menu — until the prop's own value changes, which wins
 * again. A prop left out never overrides what the person chose.
 *
 * `wrapByDefault` is the one thing the two differ on: an editor leaves long
 * lines running unless asked, a diff wraps them.
 */
export function useEditorOptions(
  options: EditorOptions | undefined,
  { wrapByDefault }: { wrapByDefault: boolean },
) {
  const [wordWrap, setWordWrap] = useState(
    options?.wordWrap === undefined ? wrapByDefault : options.wordWrap === 'on',
  )
  const [showLineNumbers, setShowLineNumbers] = useState(options?.lineNumbers !== 'off')
  const [showStatusBar, setShowStatusBar] = useState(statusBarShown(options?.statusBar))

  useEffect(() => {
    if (options?.wordWrap !== undefined) setWordWrap(options.wordWrap === 'on')
  }, [options?.wordWrap])
  useEffect(() => {
    if (options?.lineNumbers !== undefined) setShowLineNumbers(options.lineNumbers === 'on')
  }, [options?.lineNumbers])
  useEffect(() => {
    if (options?.statusBar !== undefined) setShowStatusBar(statusBarShown(options.statusBar))
  }, [options?.statusBar])

  return {
    wordWrap,
    setWordWrap,
    showLineNumbers,
    setShowLineNumbers,
    showStatusBar,
    setShowStatusBar,
  }
}
